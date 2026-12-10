#!/usr/bin/env node
'use strict';

/**
 * Trusted server-side Admin SDK bootstrap & verification script for Ruby Mart.
 * Uses Application Default Credentials (GOOGLE_APPLICATION_CREDENTIALS or
 * `gcloud auth application-default login`). Never import or ship in frontend code.
 *
 * Usage:
 *   node scripts/grantAdmin.js --email suhail0168@gmail.com
 *   node scripts/grantAdmin.js --email suhail0168@gmail.com --verify-only
 */

const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const PROJECT_ID = process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID || 'rubymart-e0c92';

function parseArgs(argv) {
  const args = { email: 'suhail0168@gmail.com', verifyOnly: false };
  for (let i = 2; i < argv.length; i += 1) {
    if (argv[i] === '--email' && argv[i + 1]) {
      args.email = String(argv[i + 1]).trim().toLowerCase();
      i += 1;
    } else if (argv[i] === '--verify-only') {
      args.verifyOnly = true;
    }
  }
  return args;
}

async function main() {
  const { email, verifyOnly } = parseArgs(process.argv);
  if (!email) {
    console.error('Error: --email is required.');
    process.exit(1);
  }

  initializeApp({
    credential: applicationDefault(),
    projectId: PROJECT_ID,
  });

  const adminAuth = getAuth();
  const db = getFirestore();

  console.log(`[Ruby Mart Admin Setup] Project: ${PROJECT_ID}`);
  console.log(`[Ruby Mart Admin Setup] Looking up Auth user: ${email}`);

  const user = await adminAuth.getUserByEmail(email);
  console.log(`  - UID: ${user.uid}`);
  console.log(`  - Email: ${user.email}`);
  console.log(`  - Email Verified: ${user.emailVerified}`);
  console.log(`  - Existing Custom Claims: ${JSON.stringify(user.customClaims || {})}`);

  if (!user.emailVerified) {
    console.error(
      'Aborted: Target account email is NOT verified in Firebase Authentication. Verify email first.'
    );
    process.exit(1);
  }

  if (!verifyOnly) {
    const nextClaims = { ...(user.customClaims || {}), admin: true };
    await adminAuth.setCustomUserClaims(user.uid, nextClaims);

    await db.collection('admins').doc(user.uid).set(
      {
        uid: user.uid,
        email: user.email,
        grantedAt: FieldValue.serverTimestamp(),
        grantedBy: 'firebase-admin-sdk-cli',
      },
      { merge: true }
    );

    const userProfileRef = db.collection('users').doc(user.uid);
    const userProfileSnap = await userProfileRef.get();
    if (userProfileSnap.exists) {
      await userProfileRef.update({
        role: 'admin',
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  }

  // Re-fetch from Firebase Auth & Firestore to verify persisted state
  const verifiedUser = await adminAuth.getUser(user.uid);
  const adminDocSnap = await db.collection('admins').doc(user.uid).get();

  const hasAdminClaim = verifiedUser.customClaims?.admin === true;
  const hasAdminDoc = adminDocSnap.exists;

  console.log('\n[Verification Result]');
  console.log(`  - Custom Claim { admin: true }: ${hasAdminClaim}`);
  console.log(`  - Firestore admins/${user.uid} exists: ${hasAdminDoc}`);

  if (!hasAdminClaim || !hasAdminDoc) {
    console.error('Verification failed: admin custom claim or admins/{uid} document is missing.');
    process.exit(1);
  }

  console.log('\nSuccess: Admin privileges granted and verified.');
  console.log('Next: Sign out in the web app and sign back in to refresh the Firebase ID token.');
}

main().catch((err) => {
  console.error('Admin setup failed:', err?.message || err);
  process.exit(1);
});
