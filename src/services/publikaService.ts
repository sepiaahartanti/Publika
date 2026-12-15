import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import {
  db,
  auth,
  OperationType,
  handleFirestoreError,
  sha256Hex,
  generateId,
} from '../firebase';
import {
  UserProfile,
  Team,
  TeamMember,
  FriendConnection,
  ContentItem,
  ContentComment,
  Invitation,
  ChatMessage,
  Platform,
  TeamRole,
  ContentStatus,
} from '../types/publika';

export async function compressImageToDataUrl(file: File, maxDim = 180): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > h) {
          if (w > maxDim) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          }
        } else {
          if (h > maxDim) {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Gagal membaca gambar'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal membuka file'));
    reader.readAsDataURL(file);
  });
}

function makeUsername(name: string, email: string): string {
  const base = (name || email.split('@')[0] || 'publika')
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 24);
  return base.length >= 2 ? base : `user_${Math.floor(100 + Math.random() * 900)}`;
}

export async function ensureUserProfile(
  uid: string,
  name: string,
  email: string,
  photoUrl?: string
): Promise<UserProfile> {
  const userRef = doc(db, 'users', uid);
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      // Ensure lookup doc exists as well
      const emailHash = await sha256Hex(email);
      await setDoc(doc(db, 'emailLookup', emailHash), {
        uid,
        name: existing.name,
        username: existing.username,
        photoUrl: existing.photoUrl || 'preset:woman-pink',
        updatedAt: serverTimestamp(),
      });
      return existing;
    }

    const cleanName = (name || email.split('@')[0] || 'Pengguna Publika').slice(0, 80);
    const username = makeUsername(cleanName, email);
    const safePhoto =
      photoUrl && photoUrl.length < 200000 ? photoUrl : 'preset:woman-pink';
    const profilePayload = {
      uid,
      name: cleanName,
      username,
      email: email.trim().toLowerCase(),
      photoUrl: safePhoto,
      bio: 'Social Media Creator di Publika',
      reminderLeadHours: 24,
      timezone: 'WIB',
      defaultPlatform: 'Instagram' as Platform,
      notificationsEnabled: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    batch.set(userRef, profilePayload);
    batch.set(doc(db, 'publicProfiles', uid), {
      uid,
      name: cleanName,
      username,
      photoUrl: safePhoto,
      updatedAt: serverTimestamp(),
    });
    const emailHash = await sha256Hex(email);
    batch.set(doc(db, 'emailLookup', emailHash), {
      uid,
      name: cleanName,
      username,
      photoUrl: safePhoto,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      ...profilePayload,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  email: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'name'
      | 'username'
      | 'photoUrl'
      | 'bio'
      | 'reminderLeadHours'
      | 'timezone'
      | 'defaultPlatform'
      | 'notificationsEnabled'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const cleanUpdates: Record<string, unknown> = {
      ...updates,
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.name === 'string') {
      cleanUpdates.name = updates.name.trim().slice(0, 80);
    }
    if (typeof updates.username === 'string') {
      cleanUpdates.username = updates.username
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_.]/g, '')
        .slice(0, 40);
    }
    if (typeof updates.bio === 'string') {
      cleanUpdates.bio = updates.bio.slice(0, 240);
    }

    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), cleanUpdates);

    const publicChanged =
      updates.name !== undefined ||
      updates.username !== undefined ||
      updates.photoUrl !== undefined;

    if (publicChanged) {
      const userSnap = await getDoc(doc(db, 'users', uid));
      const cur = userSnap.data() as UserProfile | undefined;
      const pubPayload = {
        uid,
        name: (cleanUpdates.name as string) || cur?.name || 'Publika User',
        username: (cleanUpdates.username as string) || cur?.username || 'publika',
        photoUrl: (cleanUpdates.photoUrl as string) || cur?.photoUrl || 'preset:woman-pink',
        updatedAt: serverTimestamp(),
      };
      batch.set(doc(db, 'publicProfiles', uid), pubPayload, { merge: true });
      const emailHash = await sha256Hex(email);
      batch.set(doc(db, 'emailLookup', emailHash), pubPayload, { merge: true });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribePersonalContents(
  uid: string,
  onData: (items: ContentItem[]) => void
): Unsubscribe {
  const path = `users/${uid}/contents`;
  const q = query(collection(db, path), orderBy('scheduledDate', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list: ContentItem[] = snap.docs.map((d) => ({
        ...(d.data() as Omit<ContentItem, 'scopeType'>),
        scopeType: 'personal',
      }));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function savePersonalContent(
  uid: string,
  userName: string,
  data: {
    id?: string;
    title: string;
    caption: string;
    platform: Platform;
    contentType: string;
    scheduledDate: string;
    scheduledTime: string;
    deadlineDate: string;
    status: ContentStatus;
    revisionNote?: string;
    thumbnailKey: string;
    reminderEnabled: boolean;
  },
  isNew: boolean
): Promise<string> {
  const contentId = data.id || generateId('cnt');
  const path = `users/${uid}/contents/${contentId}`;
  try {
    if (isNew) {
      await setDoc(doc(db, path), {
        id: contentId,
        title: data.title.trim().slice(0, 140),
        caption: data.caption.trim().slice(0, 2000),
        platform: data.platform,
        contentType: data.contentType.slice(0, 60),
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
        deadlineDate: data.deadlineDate,
        status: data.status,
        revisionNote: (data.revisionNote || '').slice(0, 500),
        thumbnailKey: data.thumbnailKey || 'thumb:reels-phone',
        assigneeUid: uid,
        assigneeName: userName.slice(0, 80),
        createdByUid: uid,
        reminderEnabled: data.reminderEnabled,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, path), {
        title: data.title.trim().slice(0, 140),
        caption: data.caption.trim().slice(0, 2000),
        platform: data.platform,
        contentType: data.contentType.slice(0, 60),
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
        deadlineDate: data.deadlineDate,
        status: data.status,
        revisionNote: (data.revisionNote || '').slice(0, 500),
        thumbnailKey: data.thumbnailKey || 'thumb:reels-phone',
        reminderEnabled: data.reminderEnabled,
        updatedAt: serverTimestamp(),
      });
    }
    return contentId;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deletePersonalContent(uid: string, contentId: string): Promise<void> {
  const path = `users/${uid}/contents/${contentId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedPersonalSampleContents(
  uid: string,
  userName: string
): Promise<void> {
  const batch = writeBatch(db);
  const samples = [
    {
      id: generateId('cnt'),
      title: 'Tips Produktif ala Gen Z',
      caption: '3 kebiasaan pagi biar konten media sosial tetap konsisten dan anti burnout.',
      platform: 'Instagram' as Platform,
      contentType: 'Instagram Reels',
      scheduledDate: '2026-12-16',
      scheduledTime: '17:00',
      deadlineDate: '2026-12-16',
      status: 'approved' as ContentStatus,
      thumbnailKey: 'thumb:reels-phone',
    },
    {
      id: generateId('cnt'),
      title: 'Happy New Year!',
      caption: 'Carousel refleksi akhir tahun & resolusi konten 2027 bersama audiens.',
      platform: 'Instagram' as Platform,
      contentType: 'Instagram Carousel',
      scheduledDate: '2026-12-17',
      scheduledTime: '16:00',
      deadlineDate: '2026-12-17',
      status: 'review' as ContentStatus,
      thumbnailKey: 'thumb:new-year',
    },
    {
      id: generateId('cnt'),
      title: 'Work-Life Balance',
      caption: 'Behind the scenes jadwal mingguan social media specialist.',
      platform: 'TikTok' as Platform,
      contentType: 'TikTok Video',
      scheduledDate: '2026-12-18',
      scheduledTime: '17:00',
      deadlineDate: '2026-12-18',
      status: 'draft' as ContentStatus,
      thumbnailKey: 'thumb:work-life',
    },
  ];

  for (const s of samples) {
    const ref = doc(db, `users/${uid}/contents/${s.id}`);
    batch.set(ref, {
      ...s,
      revisionNote: '',
      assigneeUid: uid,
      assigneeName: userName.slice(0, 80),
      createdByUid: uid,
      reminderEnabled: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/contents`);
  }
}

// --- Team Workspace Operations ---

export function subscribeUserTeamRefs(
  uid: string,
  onData: (refs: { teamId: string; role: TeamRole }[]) => void
): Unsubscribe {
  const path = `users/${uid}/teamRefs`;
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          teamId: d.id,
          role: (d.data().role as TeamRole) || 'staff',
        }))
      );
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function fetchTeamsByIds(
  refs: { teamId: string; role: TeamRole }[]
): Promise<Team[]> {
  const teams: Team[] = [];
  for (const r of refs) {
    const path = `teams/${r.teamId}`;
    try {
      const tSnap = await getDoc(doc(db, path));
      if (tSnap.exists()) {
        const memSnap = await getDocs(
          query(collection(db, `teams/${r.teamId}/members`), limit(50))
        );
        teams.push({
          ...(tSnap.data() as Team),
          myRole: r.role,
          memberCount: memSnap.size,
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }
  return teams;
}

export async function createTeamWorkspace(
  user: UserProfile,
  payload: {
    name: string;
    description: string;
    iconType: 'preset' | 'image' | 'emoji';
    iconValue: string;
    iconBg: string;
  }
): Promise<string> {
  const teamId = generateId('team');
  const batch = writeBatch(db);

  batch.set(doc(db, 'teams', teamId), {
    id: teamId,
    name: payload.name.trim().slice(0, 80),
    description: payload.description.trim().slice(0, 240),
    iconType: payload.iconType,
    iconValue: payload.iconValue,
    iconBg: payload.iconBg,
    workspaceCount: 1,
    ownerUid: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, `teams/${teamId}/members/${user.uid}`), {
    uid: user.uid,
    name: user.name,
    username: user.username,
    photoUrl: user.photoUrl,
    role: 'ketua',
    inviteId: '',
    joinedAt: serverTimestamp(),
  });

  batch.set(doc(db, `users/${user.uid}/teamRefs/${teamId}`), {
    teamId,
    role: 'ketua',
    joinedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return teamId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `teams/${teamId}`);
  }
}

export async function updateTeamSettings(
  teamId: string,
  updates: Partial<Pick<Team, 'name' | 'description' | 'iconType' | 'iconValue' | 'iconBg' | 'workspaceCount'>>
): Promise<void> {
  const path = `teams/${teamId}`;
  try {
    await updateDoc(doc(db, path), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeTeamMembers(
  teamId: string,
  onData: (members: TeamMember[]) => void
): Unsubscribe {
  const path = `teams/${teamId}/members`;
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as TeamMember));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeTeamContents(
  teamId: string,
  teamName: string,
  onData: (items: ContentItem[]) => void
): Unsubscribe {
  const path = `teams/${teamId}/contents`;
  const q = query(collection(db, path), orderBy('scheduledDate', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          ...(d.data() as Omit<ContentItem, 'scopeType' | 'teamId' | 'teamName'>),
          scopeType: 'team',
          teamId,
          teamName,
        }))
      );
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function saveTeamContent(
  teamId: string,
  actorUid: string,
  data: {
    id?: string;
    title: string;
    caption: string;
    platform: Platform;
    contentType: string;
    scheduledDate: string;
    scheduledTime: string;
    deadlineDate: string;
    status: ContentStatus;
    revisionNote?: string;
    thumbnailKey: string;
    assigneeUid: string;
    assigneeName: string;
    reminderEnabled: boolean;
  },
  isNew: boolean,
  isKetua: boolean
): Promise<string> {
  const contentId = data.id || generateId('tcnt');
  const path = `teams/${teamId}/contents/${contentId}`;
  try {
    if (isNew) {
      await setDoc(doc(db, path), {
        id: contentId,
        title: data.title.trim().slice(0, 140),
        caption: data.caption.trim().slice(0, 2000),
        platform: data.platform,
        contentType: data.contentType.slice(0, 60),
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
        deadlineDate: data.deadlineDate,
        status: data.status,
        revisionNote: (data.revisionNote || '').slice(0, 500),
        thumbnailKey: data.thumbnailKey || 'thumb:reels-phone',
        assigneeUid: data.assigneeUid,
        assigneeName: data.assigneeName.slice(0, 80),
        createdByUid: actorUid,
        reminderEnabled: data.reminderEnabled,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (isKetua) {
      await updateDoc(doc(db, path), {
        title: data.title.trim().slice(0, 140),
        caption: data.caption.trim().slice(0, 2000),
        platform: data.platform,
        contentType: data.contentType.slice(0, 60),
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
        deadlineDate: data.deadlineDate,
        status: data.status,
        revisionNote: (data.revisionNote || '').slice(0, 500),
        thumbnailKey: data.thumbnailKey || 'thumb:reels-phone',
        assigneeUid: data.assigneeUid,
        assigneeName: data.assigneeName.slice(0, 80),
        reminderEnabled: data.reminderEnabled,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, path), {
        title: data.title.trim().slice(0, 140),
        caption: data.caption.trim().slice(0, 2000),
        platform: data.platform,
        contentType: data.contentType.slice(0, 60),
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
        deadlineDate: data.deadlineDate,
        status: data.status,
        thumbnailKey: data.thumbnailKey || 'thumb:reels-phone',
        reminderEnabled: data.reminderEnabled,
        updatedAt: serverTimestamp(),
      });
    }
    return contentId;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteTeamContent(teamId: string, contentId: string): Promise<void> {
  const path = `teams/${teamId}/contents/${contentId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeContentComments(
  teamId: string,
  contentId: string,
  onData: (comments: ContentComment[]) => void
): Unsubscribe {
  const path = `teams/${teamId}/contents/${contentId}/comments`;
  const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as ContentComment));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function addContentComment(
  teamId: string,
  contentId: string,
  user: UserProfile,
  text: string
): Promise<void> {
  const commentId = generateId('cmt');
  const path = `teams/${teamId}/contents/${contentId}/comments/${commentId}`;
  try {
    await setDoc(doc(db, path), {
      id: commentId,
      authorUid: user.uid,
      authorName: user.name.slice(0, 80),
      text: text.trim().slice(0, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMemberRole(
  teamId: string,
  memberUid: string,
  newRole: TeamRole
): Promise<void> {
  const path = `teams/${teamId}/members/${memberUid}`;
  try {
    await updateDoc(doc(db, path), { role: newRole });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeTeamMember(teamId: string, memberUid: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, `teams/${teamId}/members/${memberUid}`));
  batch.delete(doc(db, `users/${memberUid}/teamRefs/${teamId}`));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teams/${teamId}/members/${memberUid}`);
  }
}

// --- Invitations, Friends & Chat ---

export async function sendEmailInvitation(
  sender: UserProfile,
  toEmailRaw: string,
  type: 'team' | 'friend',
  team?: { id: string; name: string }
): Promise<{ inviteId: string; recipientRegistered: boolean }> {
  const toEmail = toEmailRaw.trim().toLowerCase();
  const inviteId = generateId('inv');
  const path = `invitations/${inviteId}`;

  try {
    const emailHash = await sha256Hex(toEmail);
    const lookupSnap = await getDoc(doc(db, 'emailLookup', emailHash));
    const recipientRegistered = lookupSnap.exists();

    await setDoc(doc(db, path), {
      id: inviteId,
      type,
      fromUid: sender.uid,
      fromName: sender.name.slice(0, 80),
      fromUsername: sender.username.slice(0, 40),
      fromPhotoUrl: sender.photoUrl || 'preset:woman-pink',
      toEmail,
      teamId: team?.id || '',
      teamName: team?.name || '',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return { inviteId, recipientRegistered };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeIncomingInvitations(
  email: string,
  onData: (invites: Invitation[]) => void
): Unsubscribe {
  const normalized = email.trim().toLowerCase();
  const path = 'invitations';
  const q = query(
    collection(db, path),
    where('toEmail', '==', normalized),
    where('status', '==', 'pending'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as Invitation));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeSentInvitations(
  uid: string,
  onData: (invites: Invitation[]) => void
): Unsubscribe {
  const path = 'invitations';
  const q = query(collection(db, path), where('fromUid', '==', uid), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as Invitation));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function respondToInvitation(
  invite: Invitation,
  recipient: UserProfile,
  decision: 'accepted' | 'declined'
): Promise<void> {
  const invPath = `invitations/${invite.id}`;
  try {
    if (decision === 'declined') {
      await updateDoc(doc(db, invPath), {
        status: 'declined',
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const batch = writeBatch(db);
    batch.update(doc(db, invPath), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });

    if (invite.type === 'team' && invite.teamId) {
      batch.set(doc(db, `teams/${invite.teamId}/members/${recipient.uid}`), {
        uid: recipient.uid,
        name: recipient.name,
        username: recipient.username,
        photoUrl: recipient.photoUrl,
        role: 'staff',
        inviteId: invite.id,
        joinedAt: serverTimestamp(),
      });
      batch.set(doc(db, `users/${recipient.uid}/teamRefs/${invite.teamId}`), {
        teamId: invite.teamId,
        role: 'staff',
        joinedAt: serverTimestamp(),
      });
    }

    // Also connect as friends if not already connected
    const existingFriendSnap = await getDoc(
      doc(db, `users/${recipient.uid}/friends/${invite.fromUid}`)
    );
    if (!existingFriendSnap.exists() && invite.fromUid !== recipient.uid) {
      batch.set(doc(db, `users/${recipient.uid}/friends/${invite.fromUid}`), {
        friendUid: invite.fromUid,
        name: invite.fromName,
        username: invite.fromUsername,
        photoUrl: invite.fromPhotoUrl || 'preset:woman-pink',
        inviteId: invite.id,
        connectedAt: serverTimestamp(),
      });
      batch.set(doc(db, `users/${invite.fromUid}/friends/${recipient.uid}`), {
        friendUid: recipient.uid,
        name: recipient.name,
        username: recipient.username,
        photoUrl: recipient.photoUrl || 'preset:woman-pink',
        inviteId: invite.id,
        connectedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, invPath);
  }
}

export async function cancelInvitation(inviteId: string): Promise<void> {
  const path = `invitations/${inviteId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeFriends(
  uid: string,
  onData: (friends: FriendConnection[]) => void
): Unsubscribe {
  const path = `users/${uid}/friends`;
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as FriendConnection));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

// Team Group Chat
export function subscribeTeamMessages(
  teamId: string,
  onData: (messages: ChatMessage[]) => void
): Unsubscribe {
  const path = `teams/${teamId}/messages`;
  const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as ChatMessage));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function sendTeamMessage(
  teamId: string,
  sender: UserProfile,
  text: string
): Promise<void> {
  const msgId = generateId('msg');
  const path = `teams/${teamId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, path), {
      id: msgId,
      senderUid: sender.uid,
      senderName: sender.name.slice(0, 80),
      senderPhotoUrl: sender.photoUrl || 'preset:woman-pink',
      text: text.trim().slice(0, 1500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// 1-on-1 Direct Friend Chat
export function getDirectChatId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_');
}

export function subscribeDirectMessages(
  uidA: string,
  uidB: string,
  onData: (messages: ChatMessage[]) => void
): Unsubscribe {
  const chatId = getDirectChatId(uidA, uidB);
  const path = `chats/${chatId}/messages`;
  const chatDocRef = doc(db, 'chats', chatId);

  let innerUnsub: Unsubscribe | null = null;
  let active = true;

  getDoc(chatDocRef)
    .then((snap) => {
      if (!active) return;
      if (!snap.exists()) {
        onData([]);
        return;
      }
      const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(100));
      innerUnsub = onSnapshot(
        q,
        (msgSnap) => {
          onData(msgSnap.docs.map((d) => d.data() as ChatMessage));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, path)
      );
    })
    .catch((err) => {
      // Chat room doesn't exist yet -> empty messages
      if (String(err).includes('permission')) {
        onData([]);
      }
    });

  return () => {
    active = false;
    if (innerUnsub) innerUnsub();
  };
}

export async function sendDirectMessage(
  sender: UserProfile,
  friendUid: string,
  text: string
): Promise<void> {
  const chatId = getDirectChatId(sender.uid, friendUid);
  const [p1, p2] = [sender.uid, friendUid].sort();
  const chatRef = doc(db, 'chats', chatId);
  const msgId = generateId('dmsg');
  const msgRef = doc(db, `chats/${chatId}/messages/${msgId}`);

  try {
    const existing = await getDoc(chatRef);
    const batch = writeBatch(db);
    const cleanText = text.trim().slice(0, 1500);
    if (!existing.exists()) {
      batch.set(chatRef, {
        id: chatId,
        participant1: p1,
        participant2: p2,
        lastMessage: cleanText.slice(0, 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(chatRef, {
        lastMessage: cleanText.slice(0, 200),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(msgRef, {
      id: msgId,
      senderUid: sender.uid,
      senderName: sender.name.slice(0, 80),
      senderPhotoUrl: sender.photoUrl || 'preset:woman-pink',
      text: cleanText,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chats/${chatId}`);
  }
}

export function getAuthUid(): string | null {
  return auth.currentUser?.uid ?? null;
}
