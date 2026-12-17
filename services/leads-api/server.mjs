const SPINE_LEADS_URL = process.env.SPINE_LEADS_URL || 'https://lovecode-spine-uazjbt2grq-ue.a.run.app/leads';
import http from 'node:http';
import { Firestore } from '@google-cloud/firestore';

const PORT = Number(process.env.PORT || 8080);
const MAX_BODY_BYTES = 32_768;

let firestoreInstance;
function getDb() {
  if (!firestoreInstance) {
    firestoreInstance = new Firestore({
      projectId: process.env.GOOGLE_CLOUD_PROJECT || 'studio-4533849994-d6062',
      ignoreUndefinedProperties: true,
    });
  }
  return firestoreInstance;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': '*',
  });
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      throw new Error('BODY_TOO_LARGE');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return JSON.parse(raw);
}

function parseHubSpotError(text) {
  try {
    const parsed = JSON.parse(text);
    return {
      message: typeof parsed.message === 'string' ? parsed.message : undefined,
      category: typeof parsed.category === 'string' ? parsed.category : undefined,
    };
  } catch {
    return {};
  }
}

async function hubspotUpsertContact(token, properties) {
  try {
    const createRes = await fetch('https://api.hubapi.com/crm/v3/objects/contacts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ properties }),
    });

    if (createRes.ok) {
      const data = await createRes.json();
      return { ok: true, contactId: data.id, isExisting: false };
    }

    const errText = await createRes.text();
    const parsedErr = parseHubSpotError(errText);
    const isConflict =
      createRes.status === 409 ||
      parsedErr.category === 'CONFLICT' ||
      /already exists/i.test(parsedErr.message ?? errText);

    if (!isConflict) {
      return { ok: false, error: errText };
    }

    const idMatch = /existing id:?\s*#?\s*(\d+)/i.exec(parsedErr.message ?? errText);
    const existingId = idMatch?.[1];

    if (existingId) {
      try {
        const patchRes = await fetch(`https://api.hubapi.com/crm/v3/objects/contacts/${existingId}`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ properties }),
        });
        if (!patchRes.ok) {
          console.error('[HubSpot Sync] Existing-contact update failed:', await patchRes.text());
        }
      } catch (patchErr) {
        console.error('[HubSpot Sync] Existing-contact update threw:', patchErr instanceof Error ? patchErr.message : String(patchErr));
      }
    }

    return { ok: true, contactId: existingId, isExisting: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function hubspotLogSubmissionNote(token, contactId, noteBody) {
  try {
    const noteRes = await fetch('https://api.hubapi.com/crm/v3/objects/notes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ properties: { hs_timestamp: `${Date.now()}`, hs_note_body: noteBody } }),
    });
    if (!noteRes.ok) {
      console.error('[HubSpot Sync] Failed to create submission note:', await noteRes.text());
      return;
    }
    const noteData = await noteRes.json();
    if (!noteData.id) return;

    const assocRes = await fetch(
      `https://api.hubapi.com/crm/v4/objects/notes/${noteData.id}/associations/default/contacts/${contactId}`,
      { method: 'PUT', headers: { Authorization: `Bearer ${token}` } }
    );
    if (!assocRes.ok) {
      console.error('[HubSpot Sync] Failed to associate submission note:', await assocRes.text());
    }
  } catch (err) {
    console.error('[HubSpot Sync] Submission-note logging threw:', err instanceof Error ? err.message : String(err));
  }
}

async function handleLeadsPost(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    if (err instanceof Error && err.message === 'BODY_TOO_LARGE') {
      return sendJson(res, 413, { success: false, error: 'Request body too large.' });
    }
    return sendJson(res, 400, { success: false, error: 'Invalid request body — expected JSON.' });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendJson(res, 400, { success: false, error: 'Invalid request body — expected JSON.' });
  }

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!email || !isValidEmail(email)) {
    return sendJson(res, 400, { success: false, error: 'Please enter a valid email address.' });
  }
  body.email = email;

  const firstName = (typeof body.firstName === 'string' ? body.firstName.trim() : '') || email.split('@')[0] || 'Visitor';
  const lastName = (typeof body.lastName === 'string' ? body.lastName.trim() : '') || 'Ministry';
  body.firstName = firstName;
  body.lastName = lastName;

  const smsConsent = body.smsConsent === true;
  body.smsConsent = smsConsent;
  body.smsConsentText = smsConsent && typeof body.smsConsentText === 'string' ? body.smsConsentText : null;
  body.smsConsentAt = smsConsent ? new Date().toISOString() : null;

  let firestoreOk = false;
  let emailOk = false;
  let hubspotOk = false;
  let leadId;
  let docRef;
  const channelErrors = {};

  // 1) Firestore write via Application Default Credentials
  try {
    const db = getDb();
    docRef = await db.collection('leads').add({
      ...body,
      createdAt: new Date().toISOString(),
      status: 'new',
    });
    const incomingSource = typeof body.source === 'string' ? body.source.trim() : '';
    if (!incomingSource || incomingSource === 'ministrymotion') {
      void fetch(SPINE_LEADS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          source: 'ministrymotion',
          organizationName: typeof body.churchName === 'string' ? body.churchName.trim() : '',
          notes: typeof body.notes === 'string' ? body.notes.trim() : '',
        }),
      }).catch(() => {});
    }
    leadId = docRef.id;
    firestoreOk = true;
  } catch (firestoreError) {
    const msg = firestoreError instanceof Error ? firestoreError.message : String(firestoreError);
    console.error('[Lead Submission] Firestore write failed:', msg);
    channelErrors.firestore = msg;
  }

  // 2) Resend email (optional if RESEND_API_KEY / SMTP_PASS is set)
  try {
    const apiKey = process.env.RESEND_API_KEY || process.env.SMTP_PASS;
    if (apiKey) {
      const emailResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: '"MinistryMotion" <hello@ministrymotion.com>',
          to: process.env.LEAD_NOTIFICATION_EMAIL || 'ahkeem@dardenbehavioralcounseling.com',
          subject: `New Lead: ${body.firstName || ''} ${body.lastName || ''} - ${body.churchName || body.source || 'Website'}`,
          html: `
            <h2>New MinistryMotion Lead</h2>
            <div style="font-family: sans-serif; line-height: 1.6;">
              <p><strong>Name:</strong> ${body.firstName || ''} ${body.lastName || ''}</p>
              <p><strong>Email:</strong> ${body.email || ''}</p>
              <p><strong>Phone:</strong> ${body.phone || 'N/A'}</p>
              <p><strong>SMS marketing consent:</strong> ${smsConsent ? `Yes (${body.smsConsentAt})` : 'No'}</p>
              <p><strong>Church / Org:</strong> ${body.churchName || 'N/A'}</p>
              <p><strong>Church Size:</strong> ${body.churchSize || 'N/A'}</p>
              <p><strong>Role/Title:</strong> ${body.role || 'N/A'}</p>
              <p><strong>Source:</strong> ${body.source || 'Website UI'}</p>
              ${body.notes ? `<p><strong>Notes:</strong> ${body.notes}</p>` : ''}
            </div>
          `,
        }),
      });
      if (emailResponse.ok) {
        emailOk = true;
      } else {
        channelErrors.email = await emailResponse.text();
      }
    } else {
      channelErrors.email = 'RESEND_API_KEY / SMTP_PASS not configured';
    }
  } catch (emailError) {
    channelErrors.email = emailError instanceof Error ? emailError.message : String(emailError);
  }

  // 3) HubSpot CRM synchronization
  let hubspotExisting = false;
  const hubspotToken = process.env.HUBSPOT_ACCESS_TOKEN;
  if (hubspotToken) {
    try {
      const properties = {
        email: body.email || '',
        firstname: body.firstName || '',
        lastname: body.lastName || '',
        phone: body.phone || '',
        company: body.churchName || '',
        jobtitle: body.role || '',
        hs_lead_status: 'NEW',
      };

      const hsResult = await hubspotUpsertContact(hubspotToken, properties);
      if (!hsResult.ok) {
        channelErrors.hubspot = hsResult.error || 'unknown HubSpot error';
      } else {
        hubspotOk = true;
        hubspotExisting = Boolean(hsResult.isExisting);
        leadId = leadId ?? hsResult.contactId;

        if (hsResult.contactId) {
          const noteBody = [
            `New website form submission${hsResult.isExisting ? ' (repeat/returning contact)' : ''}`,
            `Name: ${body.firstName || ''} ${body.lastName || ''}`.trim(),
            `Email: ${body.email || 'N/A'}`,
            `Church/Org: ${body.churchName || 'N/A'}`,
            `Church Size: ${body.churchSize || 'N/A'}`,
            `SMS marketing consent: ${smsConsent ? `Yes, ${body.smsConsentAt}` : 'No'}`,
            `Source: ${body.source || 'Website UI'}`,
            body.notes ? `Notes: ${body.notes}` : null,
            Array.isArray(body.interests) && body.interests.length > 0 ? `Interests: ${body.interests.join(', ')}` : null,
            `Submitted: ${new Date().toISOString()}`,
          ]
            .filter(Boolean)
            .join('\n');
          await hubspotLogSubmissionNote(hubspotToken, hsResult.contactId, noteBody);
        }

        if (firestoreOk && docRef && hsResult.contactId) {
          docRef
            .update({
              hubspotContactId: hsResult.contactId,
              hubspotSyncedAt: new Date().toISOString(),
            })
            .catch((dbErr) => console.error('[HubSpot Sync] Failed to tag Firestore doc:', dbErr.message));
        }
      }
    } catch (hubspotErr) {
      channelErrors.hubspot = hubspotErr instanceof Error ? hubspotErr.message : String(hubspotErr);
    }
  } else {
    channelErrors.hubspot = 'HUBSPOT_ACCESS_TOKEN not configured';
  }

  const captured = firestoreOk || emailOk || hubspotOk;
  if (captured) {
    return sendJson(res, 200, {
      success: true,
      leadId,
      channels: { firestore: firestoreOk, email: emailOk, hubspot: hubspotOk, hubspotExisting },
    });
  }

  console.error('[Lead Submission Fatal] All capture channels failed:', channelErrors);
  return sendJson(res, 500, {
    success: false,
    error: 'Failed to capture lead through any channel.',
    channelErrors,
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'Content-Type',
      'cache-control': 'no-store',
    });
    return res.end();
  }
  if (req.method === 'GET' && url.pathname === '/health') {
    return sendJson(res, 200, { ok: true, service: 'ministrymotion-leads' });
  }
  if (req.method === 'POST' && (url.pathname === '/api/leads' || url.pathname === '/')) {
    return handleLeadsPost(req, res);
  }
  return sendJson(res, 404, { success: false, error: 'Not found.' });
});

server.listen(PORT, () => {
  console.log(`[ministrymotion-leads] listening on :${PORT}`);
});
