import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import fs from 'fs';

// Security rules verification test suite for the Dirty Dozen payloads.
export async function runSecurityTests() {
  const testEnv = await initializeTestEnvironment({
    projectId: 'bondhumela-rules-test',
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf8'),
    },
  });

  const userA = testEnv.authenticatedContext('userA', { email: 'a@example.com', email_verified: true });
  const userB = testEnv.authenticatedContext('userB', { email: 'b@example.com', email_verified: true });
  const userC = testEnv.authenticatedContext('userC', { email: 'c@example.com', email_verified: true });
  const spoofAdmin = testEnv.authenticatedContext('spoof', { email: 'rahimspvlogs@gmail.com', email_verified: false });
  const realAdmin = testEnv.authenticatedContext('admin1', { email: 'rahimspvlogs@gmail.com', email_verified: true });

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', 'userA'), {
      uid: 'userA',
      displayName: 'User A',
      bio: '',
      city: 'Dhaka',
      photoUrl: '',
      coverUrl: '',
      isBlocked: false,
      isSample: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'users', 'userB'), {
      uid: 'userB',
      displayName: 'User B',
      bio: '',
      city: 'Dhaka',
      photoUrl: '',
      coverUrl: '',
      isBlocked: true,
      isSample: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'chats', 'userA_userB'), {
      participants: ['userA', 'userB'],
      userAId: 'userA',
      userAName: 'User A',
      userAPhoto: '',
      userBId: 'userB',
      userBName: 'User B',
      userBPhoto: '',
      lastMessage: 'Hi',
      lastSenderId: 'userA',
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  // 1. Unverified Admin Email Spoof
  await assertFails(
    setDoc(doc(spoofAdmin.firestore(), 'announcements', 'ann1'), {
      authorId: 'spoof',
      authorName: 'Spoof',
      title: 'Test',
      body: 'Spoof',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );

  // 2. Shadow Field Injection on Profile
  await assertFails(
    updateDoc(doc(userA.firestore(), 'users', 'userA'), {
      displayName: 'Updated',
      role: 'admin',
      updatedAt: serverTimestamp(),
    }),
  );

  // 3. Self-Unblock Attempt
  await assertFails(
    updateDoc(doc(userB.firestore(), 'users', 'userB'), {
      isBlocked: false,
      updatedAt: serverTimestamp(),
    }),
  );

  // 6 & 7. Third-Party & Admin Private Message Read/Write
  await assertFails(getDoc(doc(userC.firestore(), 'chats', 'userA_userB')));
  await assertFails(getDoc(doc(realAdmin.firestore(), 'chats', 'userA_userB')));
  await assertFails(
    setDoc(doc(userC.firestore(), 'chats', 'userA_userB', 'messages', 'm1'), {
      chatId: 'userA_userB',
      senderId: 'userC',
      text: 'Intrusion',
      createdAt: serverTimestamp(),
    }),
  );

  // 11. Oversized ID Poisoning
  await assertFails(
    setDoc(doc(userA.firestore(), 'posts', 'a'.repeat(200)), {
      authorId: 'userA',
      authorName: 'User A',
      authorPhoto: '',
      text: 'Hello',
      photoUrl: '',
      visibility: 'public',
      likeCount: 0,
      loveCount: 0,
      hahaCount: 0,
      wowCount: 0,
      sadCount: 0,
      commentCount: 0,
      isSample: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );

  // Legit owner profile update succeeds
  await assertSucceeds(
    updateDoc(doc(userA.firestore(), 'users', 'userA'), {
      displayName: 'User A Updated',
      updatedAt: serverTimestamp(),
    }),
  );

  // Clean up
  await assertSucceeds(deleteDoc(doc(realAdmin.firestore(), 'users', 'userB')));
  await testEnv.cleanup();
}
