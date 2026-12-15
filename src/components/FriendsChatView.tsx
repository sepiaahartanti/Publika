import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Mail, Send, Check, X, MessageCircle, UserPlus, Trash2, Users } from 'lucide-react';
import {
  ChatMessage,
  FriendConnection,
  Invitation,
  Team,
  UserProfile,
} from '../types/publika';
import {
  cancelInvitation,
  respondToInvitation,
  sendDirectMessage,
  sendEmailInvitation,
  subscribeDirectMessages,
} from '../services/publikaService';
import { AvatarDisplay, DottedSwirlCorner } from './WhimsyDecorations';

interface FriendsChatViewProps {
  user: UserProfile;
  friends: FriendConnection[];
  teams: Team[];
  incomingInvites: Invitation[];
  sentInvites: Invitation[];
  onRefreshTeams: () => Promise<void>;
  onOpenTeamChat: () => void;
}

export function FriendsChatView({
  user,
  friends,
  teams,
  incomingInvites,
  sentInvites,
  onRefreshTeams,
  onOpenTeamChat,
}: FriendsChatViewProps) {
  const [selectedFriend, setSelectedFriend] = useState<FriendConnection | null>(
    friends[0] || null
  );
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [inviteMsg, setInviteMsg] = useState('');

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!selectedFriend && friends.length > 0) {
      setSelectedFriend(friends[0]);
    }
  }, [friends, selectedFriend]);

  useEffect(() => {
    if (!selectedFriend) {
      setMessages([]);
      return;
    }
    const unsub = subscribeDirectMessages(user.uid, selectedFriend.friendUid, setMessages);
    return () => unsub();
  }, [user.uid, selectedFriend]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendFriendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    setInviteMsg('');
    try {
      const res = await sendEmailInvitation(user, inviteEmail, 'friend');
      setInviteEmail('');
      setInviteMsg(
        res.recipientRegistered
          ? 'Undangan pertemanan terkirim! Setelah diterima, kalian langsung bisa chatting.'
          : 'Undangan tersimpan! Temanmu akan melihatnya saat masuk ke Publika dengan email tersebut.'
      );
    } catch {
      setInviteMsg('Gagal mengirim undangan. Pastikan format email benar.');
    } finally {
      setInviting(false);
    }
  };

  const handleRespond = async (inv: Invitation, decision: 'accepted' | 'declined') => {
    await respondToInvitation(inv, user, decision);
    if (decision === 'accepted' && inv.type === 'team') {
      await onRefreshTeams();
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFriend || !chatText.trim()) return;
    const text = chatText.trim();
    setChatText('');
    await sendDirectMessage(user, selectedFriend.friendUid, text);
  };

  return (
    <div className="relative w-full min-h-[calc(100vh-132px)] bg-[#FCFFE0] overflow-hidden">
      <DottedSwirlCorner color="#34C2C1" className="w-28 sm:w-36 absolute top-0 left-0 opacity-80" />
      <DottedSwirlCorner color="#34C2C1" flip className="w-28 sm:w-36 absolute top-0 right-0 opacity-80" />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-5">
        {/* Header & Email Friend Invite Bar */}
        <div className="bg-white/95 rounded-3xl p-5 shadow-md border-2 border-[#34C2C1]/50">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-hellprint text-2xl sm:text-3xl text-[#B5175E]">
                Obrolan & Koneksi Teman
              </h2>
              <p className="font-silverstone text-xs sm:text-sm text-[#4A2538]">
                Undang teman via email untuk terhubung dan berdiskusi seputar konten kapan saja.
              </p>
            </div>

            <form onSubmit={handleSendFriendInvite} className="flex items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Mail className="w-4 h-4 text-[#34C2C1] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Undang teman via email..."
                  className="w-full pl-10 pr-3 py-2.5 rounded-full bg-[#FCFFE0] border-2 border-[#D1E86F] focus:border-[#34C2C1] focus:outline-none font-silverstone text-sm"
                />
              </div>
              <motion.button
                type="submit"
                disabled={inviting}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="px-5 py-2.5 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-base shadow-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                {inviting ? '...' : 'Undang'}
              </motion.button>
            </form>
          </div>
          {inviteMsg && (
            <p className="mt-3 font-silverstone text-xs font-bold text-[#0F766E] bg-[#CCFBF1] px-4 py-2 rounded-2xl">
              {inviteMsg}
            </p>
          )}
        </div>

        {/* Incoming Invitations */}
        {incomingInvites.length > 0 && (
          <div className="bg-[#ECFAAC] rounded-3xl p-4 sm:p-5 shadow-md border-2 border-[#B5175E]/30">
            <h3 className="font-bwp text-xl text-[#B5175E] mb-3">
              Undangan Masuk ({incomingInvites.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {incomingInvites.map((inv) => (
                <div
                  key={inv.id}
                  className="bg-white rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarDisplay photoUrl={inv.fromPhotoUrl} name={inv.fromName} size={42} />
                    <div className="min-w-0">
                      <p className="font-silverstone text-sm font-bold text-[#2B192E] truncate">
                        {inv.fromName}
                      </p>
                      <p className="font-silverstone text-xs text-[#E84C98] font-bold truncate">
                        {inv.type === 'team'
                          ? `Mengajak gabung tim: ${inv.teamName}`
                          : 'Ingin terhubung sebagai teman'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRespond(inv, 'accepted')}
                      className="w-9 h-9 rounded-full bg-[#34C2C1] text-white flex items-center justify-center shadow-xs cursor-pointer"
                      aria-label="Terima undangan"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRespond(inv, 'declined')}
                      className="w-9 h-9 rounded-full bg-[#FCE7F3] text-[#B5175E] flex items-center justify-center cursor-pointer"
                      aria-label="Tolak undangan"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chat Area: Friends Sidebar + Live Chat Room */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Connected Friends List */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-3xl p-4 shadow-md border-2 border-[#D1E86F]">
              <h3 className="font-bwp text-xl text-[#B5175E] mb-3">
                Teman Terhubung ({friends.length})
              </h3>
              {friends.length === 0 ? (
                <p className="font-silverstone text-xs text-[#6E495B] py-4 text-center">
                  Belum ada teman terhubung. Kirim undangan email di atas untuk mulai chatting!
                </p>
              ) : (
                <div className="space-y-2">
                  {friends.map((f) => {
                    const active = selectedFriend?.friendUid === f.friendUid;
                    return (
                      <button
                        key={f.friendUid}
                        type="button"
                        onClick={() => setSelectedFriend(f)}
                        className={`w-full text-left p-3 rounded-2xl flex items-center gap-3 transition-all cursor-pointer ${
                          active
                            ? 'bg-[#34C2C1] text-[#FCFFE0] shadow-sm'
                            : 'bg-[#FCFFE0] text-[#2B192E] hover:bg-[#ECFAAC]'
                        }`}
                      >
                        <AvatarDisplay photoUrl={f.photoUrl} name={f.name} size={40} />
                        <div className="min-w-0">
                          <p className="font-silverstone text-sm font-bold truncate">{f.name}</p>
                          <p
                            className={`font-silverstone text-xs truncate ${
                              active ? 'text-[#FCFFE0]/90' : 'text-[#6E495B]'
                            }`}
                          >
                            @{f.username}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {teams.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenTeamChat}
                  className="mt-4 w-full py-2.5 rounded-full bg-[#B5175E] text-[#FCFFE0] font-bwp text-base flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Users className="w-4 h-4" /> Buka Grup Chat Tim ({teams.length})
                </button>
              )}
            </div>

            {/* Sent Pending Invites */}
            {sentInvites.filter((i) => i.status === 'pending').length > 0 && (
              <div className="bg-white rounded-3xl p-4 shadow-sm border border-[#D1E86F]">
                <h4 className="font-bwp text-base text-[#6E495B] mb-2">Menunggu Konfirmasi</h4>
                <div className="space-y-2">
                  {sentInvites
                    .filter((i) => i.status === 'pending')
                    .map((inv) => (
                      <div
                        key={inv.id}
                        className="flex items-center justify-between text-xs font-silverstone bg-[#FCFFE0] px-3 py-2 rounded-xl"
                      >
                        <span className="truncate text-[#4A2538]">{inv.toEmail}</span>
                        <button
                          type="button"
                          onClick={() => cancelInvitation(inv.id)}
                          className="text-[#B5175E] ml-2 cursor-pointer"
                          aria-label="Batalkan undangan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>

          {/* 1-on-1 Chat Room */}
          <div className="lg:col-span-8 bg-white rounded-3xl p-4 sm:p-5 shadow-md border-2 border-[#34C2C1]/40 flex flex-col h-[430px]">
            {!selectedFriend ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
                <div className="w-16 h-16 rounded-full bg-[#ECFAAC] flex items-center justify-center mb-3">
                  <MessageCircle className="w-8 h-8 text-[#B5175E]" />
                </div>
                <h3 className="font-hellprint text-2xl text-[#B5175E]">Mulai Obrolan</h3>
                <p className="font-silverstone text-sm text-[#6E495B] mt-1 max-w-sm">
                  Pilih teman di daftar sebelah kiri atau undang rekan via email untuk berdiskusi ide konten langsung.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 pb-3 border-b border-[#D1E86F]">
                  <AvatarDisplay
                    photoUrl={selectedFriend.photoUrl}
                    name={selectedFriend.name}
                    size={42}
                  />
                  <div>
                    <h3 className="font-bwp text-xl text-[#B5175E] leading-none">
                      {selectedFriend.name}
                    </h3>
                    <p className="font-silverstone text-xs text-[#34C2C1] font-bold mt-0.5">
                      @{selectedFriend.username} · Terhubung
                    </p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
                  {messages.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-center">
                      <p className="font-silverstone text-sm text-[#6E495B]">
                        Belum ada pesan dengan {selectedFriend.name}. Kirim sapaan pertamamu!
                      </p>
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isMine = m.senderUid === user.uid;
                      return (
                        <div
                          key={m.id}
                          className={`flex items-end gap-2 ${
                            isMine ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          {!isMine && (
                            <AvatarDisplay
                              photoUrl={m.senderPhotoUrl}
                              name={m.senderName}
                              size={28}
                            />
                          )}
                          <div
                            className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm font-silverstone shadow-xs ${
                              isMine
                                ? 'bg-[#B5175E] text-[#FCFFE0] rounded-br-sm'
                                : 'bg-[#FCFFE0] text-[#2B192E] border border-[#D1E86F] rounded-bl-sm'
                            }`}
                          >
                            {m.text}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={endRef} />
                </div>

                <form onSubmit={handleSendChat} className="pt-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder={`Kirim pesan ke ${selectedFriend.name}...`}
                    className="flex-1 px-4 py-2.5 rounded-full bg-[#FCFFE0] border-2 border-[#D1E86F] focus:border-[#34C2C1] focus:outline-none font-silverstone text-sm"
                  />
                  <button
                    type="submit"
                    aria-label="Kirim pesan"
                    className="w-11 h-11 rounded-full bg-[#34C2C1] text-white flex items-center justify-center shadow-md hover:brightness-95 active:scale-95 transition-transform cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
