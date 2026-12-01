import { useState, useEffect, useRef } from "react";
import { auth, signInWithGoogle, db } from "./firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  setDoc,
  getDoc
} from "firebase/firestore";
import { initPush, notifyUser } from "./push";
import {
  checkForUpdate,
  fetchLatestRelease,
  publishVersion,
  openUpdate
} from "./update";

const COLORS = {
  bg: "#0a0f1e",
  card: "#111827",
  cardBorder: "#1e2d45",
  accent: "#f59e0b",
  text: "#f1f5f9",
  muted: "#94a3b8",
  green: "#22c55e",
  blue: "#3b82f6",
  red: "#ef4444",
};
const FONT = "'Sora', sans-serif";
const ADMIN_EMAIL = "emailnabonswendepourde@gmail.com";
const CLOUDINARY_CLOUD = "doqq7quf4";
const CLOUDINARY_UPLOAD_PRESET = "elec_burkina";

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeTab, setActiveTab] = useState("feed");
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [registerData, setRegisterData] = useState({ name: "", ville: "", specialite: "", email: "", password: "" });
  const [newPost, setNewPost] = useState("");
  const [postType, setPostType] = useState("post");
  const [postImages, setPostImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [chatWith, setChatWith] = useState(null);
  const [newMsg, setNewMsg] = useState("");
  const [notification, setNotification] = useState(null);
  const [viewProfile, setViewProfile] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [loading, setLoading] = useState(true);
  const [commentInputs, setCommentInputs] = useState({});
  const [updateInfo, setUpdateInfo] = useState(null);
  const [updateHidden, setUpdateHidden] = useState(false);
  const [ghRelease, setGhRelease] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const fileRef = useRef();
  const showNotifRef = useRef(null);

  const showNotif = (msg, type = "success") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };
  showNotifRef.current = showNotif;

  const uploadImage = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    formData.append("cloud_name", CLOUDINARY_CLOUD);
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`,
      { method: "POST", body: formData }
    );
    const data = await res.json();
    return data.secure_url;
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (postImages.length + files.length > 4) {
      showNotif("Maximum 4 photos", "error");
      return;
    }
    setUploading(true);
    for (const file of files) {
      const url = await uploadImage(file);
      setPostImages(prev => [...prev, url]);
    }
    setUploading(false);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      try {
        if (u) {
          setUser(u);
          const snap = await getDoc(doc(db, "users", u.uid));
          if (snap.exists()) {
            setProfile(snap.data());
          }
        } else {
          setUser(null);
          setProfile(null);
        }
      } catch (e) {
        console.log("Erreur auth:", e);
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // Notifications push : enregistre l'appareil une fois l'utilisateur connecté.
  // Placé avant le contrôle `approved` pour que les comptes en attente
  // reçoivent aussi leur notification de validation.
  useEffect(() => {
    if (!user) return;
    initPush(
      user.uid,
      (data) => {
        if (data && data.route === "messages") setActiveTab("messages");
      },
      ({ title, body }) => showNotifRef.current(`${title} — ${body}`)
    );
  }, [user]);

  useEffect(() => {
    checkForUpdate().then(setUpdateInfo).catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setUsers([]);
      return;
    }
    const unsub = onSnapshot(
      collection(db, "users"),
      (snap) => setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      (e) => console.log("users:", e.code)
    );
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!user) {
      setPosts([]);
      return;
    }
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      (e) => console.log("posts:", e.code)
    );
    return () => unsub();
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithEmailAndPassword(auth, loginData.email, loginData.password);
    } catch (e) {
      showNotif("Email ou mot de passe incorrect", "error");
    }
  };

  const handleGoogle = async () => {
    try {
      const u = await signInWithGoogle();
      const snap = await getDoc(doc(db, "users", u.uid));
      if (!snap.exists()) {
        const nom = u.displayName || (u.email || "").split("@")[0] || "Membre";
        await setDoc(doc(db, "users", u.uid), {
          name: nom,
          email: u.email,
          avatar: nom.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2),
          ville: "",
          specialite: "",
          bio: "",
          approved: u.email === ADMIN_EMAIL,
          role: u.email === ADMIN_EMAIL ? "admin" : "electricien",
          online: true,
          createdAt: serverTimestamp()
        });
      }
    } catch (e) {
      // Annulation par l'utilisateur : pas de message d'erreur.
      if (
        e?.code === "auth/popup-closed-by-user" ||
        e?.code === "auth/cancelled-popup-request" ||
        e?.message === "User cancelled flow"
      ) {
        return;
      }
      console.log("Google:", e?.code || e?.message || e);
      showNotif("Erreur connexion Google", "error");
    }
  };

  const handleRegister = async () => {
    if (!registerData.name || !registerData.ville || !registerData.email) {
      showNotif("Remplis tous les champs", "error");
      return;
    }
    try {
      const result = await createUserWithEmailAndPassword(auth, registerData.email, registerData.password);
      await setDoc(doc(db, "users", result.user.uid), {
        name: registerData.name,
        email: registerData.email,
        avatar: registerData.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2),
        ville: registerData.ville,
        specialite: registerData.specialite || "Électricité générale",
        bio: "",
        approved: registerData.email === ADMIN_EMAIL,
        role: registerData.email === ADMIN_EMAIL ? "admin" : "electricien",
        online: false,
        createdAt: serverTimestamp()
      });
      showNotif("Inscription envoyée ! En attente de validation.");
    } catch (e) {
      showNotif("Erreur : " + e.message, "error");
    }
  };

  const approveUser = async (userId) => {
    await updateDoc(doc(db, "users", userId), { approved: true });
    showNotif("Électricien approuvé !");
  };

  const downloadUpdate = async () => {
    if (!updateInfo?.apkUrl) return;
    try {
      await openUpdate(updateInfo.apkUrl);
    } catch (e) {
      showNotif("Téléchargement impossible", "error");
    }
  };

  const checkRelease = async () => {
    try {
      const rel = await fetchLatestRelease();
      setGhRelease(rel);
      showNotif(`Release ${rel.latestVersionName} trouvée`);
    } catch (e) {
      showNotif("Lecture de GitHub impossible", "error");
    }
  };

  const publishRelease = async () => {
    if (!ghRelease) return;
    setPublishing(true);
    try {
      await publishVersion(ghRelease);
      showNotif("Mise à jour publiée !");

      // Le téléphone de l'admin est lui aussi concerné : on réévalue
      // immédiatement pour afficher la fenêtre de mise à jour.
      const next = await checkForUpdate();
      if (next) {
        setUpdateHidden(false);
        setUpdateInfo(next);
      }
    } catch (e) {
      showNotif("Publication impossible", "error");
    } finally {
      setPublishing(false);
    }
  };

  const submitPost = async () => {
    if (!newPost.trim() && postImages.length === 0) return;
    await addDoc(collection(db, "posts"), {
      userId: user.uid,
      content: newPost,
      images: postImages,
      likes: [],
      comments: [],
      type: postType,
      createdAt: serverTimestamp()
    });
    setNewPost("");
    setPostImages([]);
    showNotif("Publication ajoutée !");
  };

  const toggleLike = async (postId, likes) => {
    const liked = likes.includes(user.uid);
    await updateDoc(doc(db, "posts", postId), {
      likes: liked ? likes.filter(id => id !== user.uid) : [...likes, user.uid]
    });
  };

  const submitComment = async (postId) => {
    const text = commentInputs[postId];
    if (!text?.trim()) return;
    const post = posts.find(p => p.id === postId);
    const newComments = [...(post.comments || []), { userId: user.uid, text }];
    await updateDoc(doc(db, "posts", postId), { comments: newComments });
    setCommentInputs({ ...commentInputs, [postId]: "" });
  };

  const sendMessage = async () => {
    if (!newMsg.trim()) return;
    const key = [user.uid, chatWith.id].sort().join("_");
    const text = newMsg;
    await addDoc(collection(db, "messages", key, "chats"), {
      from: user.uid,
      text,
      createdAt: serverTimestamp()
    });
    setNewMsg("");
    // Notification push au destinataire (asynchrone, ne bloque pas l'envoi)
    notifyUser({
      toUid: chatWith.id,
      title: profile.name || "Nouveau message",
      body: text,
      data: { fromUid: user.uid },
    });
  };

  const openChat = (u) => {
    setChatWith(u);
    const key = [user.uid, u.id].sort().join("_");
    const q = query(collection(db, "messages", key, "chats"), orderBy("createdAt", "asc"));
    onSnapshot(q, (snap) => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    setActiveTab("messages");
  };

  const S = {
    app: { fontFamily: FONT, background: COLORS.bg, minHeight: "100vh", color: COLORS.text, maxWidth: 480, margin: "0 auto" },
    card: { background: COLORS.card, border: `1px solid ${COLORS.cardBorder}`, borderRadius: 16, padding: 16, marginBottom: 12 },
    btn: { background: COLORS.accent, color: "#0a0f1e", border: "none", borderRadius: 10, padding: "10px 20px", fontFamily: FONT, fontWeight: 700, fontSize: 14, cursor: "pointer" },
    btnOutline: { background: "transparent", color: COLORS.accent, border: `1.5px solid ${COLORS.accent}`, borderRadius: 10, padding: "8px 16px", fontFamily: FONT, fontWeight: 600, fontSize: 13, cursor: "pointer" },
    input: { background: "#1e2d45", border: `1px solid ${COLORS.cardBorder}`, borderRadius: 10, padding: "10px 14px", color: COLORS.text, fontFamily: FONT, fontSize: 14, width: "100%", boxSizing: "border-box", outline: "none" },
    avatar: (c = COLORS.accent) => ({ width: 42, height: 42, borderRadius: "50%", background: c, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 15, color: "#0a0f1e", flexShrink: 0 }),
    tab: (a) => ({ flex: 1, padding: "12px 0", background: a ? COLORS.accent : "transparent", color: a ? "#0a0f1e" : COLORS.muted, border: "none", fontFamily: FONT, fontWeight: 700, fontSize: 12, cursor: "pointer" }),
  };

  const updateModal = updateInfo && !updateHidden ? (
    <UpdateModal
      info={updateInfo}
      onDownload={downloadUpdate}
      onLater={() => setUpdateHidden(true)}
    />
  ) : null;

  if (loading) return (
    <div style={{ ...S.app, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800;900&display=swap');`}</style>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 48 }}>⚡</div>
        <p style={{ color: COLORS.accent, fontWeight: 700 }}>Chargement...</p>
      </div>
    </div>
  );

  if (lightbox) return (
    <div style={{ position: "fixed", inset: 0, background: "#000000ee", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => setLightbox(null)}>
      <img src={lightbox} alt="" style={{ maxWidth: "95vw", maxHeight: "90vh", borderRadius: 12, objectFit: "contain" }} />
      <div style={{ position: "absolute", top: 20, right: 20, color: "#fff", fontSize: 28, cursor: "pointer" }}>✕</div>
    </div>
  );

  if (!user || !profile) return (
    <>
      <LoginPage S={S} loginData={loginData} setLoginData={setLoginData} registerData={registerData} setRegisterData={setRegisterData} handleLogin={handleLogin} handleGoogle={handleGoogle} handleRegister={handleRegister} notification={notification} />
      {updateModal}
    </>
  );

  if (!profile.approved) return (
    <div style={{ ...S.app, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: 24 }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800;900&display=swap');`}</style>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 48 }}>⏳</div>
        <h2 style={{ color: COLORS.accent }}>En attente</h2>
        <p style={{ color: COLORS.muted }}>Ton compte est en attente de validation.</p>
        <button style={{ ...S.btnOutline, marginTop: 16 }} onClick={() => signOut(auth)}>Se déconnecter</button>
      </div>
      {updateModal}
    </div>
  );

  const pendingUsers = users.filter(u => !u.approved && u.role !== "admin");
  const approvedUsers = users.filter(u => u.approved && u.id !== user.uid);

  return (
    <div style={{ ...S.app, display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800;900&display=swap');`}</style>
      {notification && <Notif n={notification} />}
      {updateModal}

      <div style={{ background: COLORS.card, borderBottom: `1px solid ${COLORS.cardBorder}`, padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 22 }}>⚡</span>
          <span style={{ fontWeight: 900, fontSize: 20, color: COLORS.accent }}>ElecBurkina</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {profile.role === "admin" && pendingUsers.length > 0 && (
            <div style={{ background: COLORS.red, color: "#fff", borderRadius: "50%", width: 20, height: 20, fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, cursor: "pointer" }} onClick={() => setActiveTab("admin")}>{pendingUsers.length}</div>
          )}
          <div style={{ ...S.avatar(COLORS.accent), cursor: "pointer" }} onClick={() => setViewProfile(profile)}>{profile.avatar}</div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", paddingBottom: 70 }}>
        {activeTab === "feed" && (
          <div style={{ padding: 14 }}>
            <div style={S.card}>
              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                {["post", "mission"].map(t => (
                  <button key={t} style={{ ...postType === t ? S.btn : S.btnOutline, padding: "7px 16px", fontSize: 12, flex: 1 }} onClick={() => setPostType(t)}>
                    {t === "post" ? "📸 Publication" : "🚨 Mission"}
                  </button>
                ))}
              </div>
              <textarea style={{ ...S.input, minHeight: 80, resize: "none", marginBottom: 10 }}
                placeholder={postType === "post" ? "Montre ton travail..." : "Décris la mission..."}
                value={newPost} onChange={e => setNewPost(e.target.value)} />
              {postImages.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: postImages.length === 1 ? "1fr" : "1fr 1fr", gap: 6, marginBottom: 10 }}>
                  {postImages.map((img, i) => (
                    <div key={i} style={{ position: "relative" }}>
                      <img src={img} alt="" style={{ width: "100%", height: postImages.length === 1 ? 200 : 120, objectFit: "cover", borderRadius: 10 }} />
                      <div style={{ position: "absolute", top: 6, right: 6, background: "#000000aa", color: "#fff", borderRadius: "50%", width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 12 }} onClick={() => setPostImages(prev => prev.filter((_, j) => j !== i))}>✕</div>
                    </div>
                  ))}
                </div>
              )}
              <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: "none" }} onChange={handleImageUpload} />
              <div style={{ display: "flex", gap: 8 }}>
                <button style={{ ...S.btnOutline, flex: 1 }} onClick={() => fileRef.current.click()}>
                  {uploading ? "⏳ Envoi..." : `📷 ${postImages.length > 0 ? postImages.length + " photo(s)" : "Photos"}`}
                </button>
                <button style={{ ...S.btn, flex: 1 }} onClick={submitPost} disabled={uploading}>Publier</button>
              </div>
            </div>

            {posts.map(post => {
              const author = users.find(u => u.id === post.userId);
              if (!author) return null;
              const liked = (post.likes || []).includes(user.uid);
              return (
                <div key={post.id} style={S.card}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                    <div style={{ ...S.avatar(COLORS.blue), cursor: "pointer" }} onClick={() => setViewProfile(author)}>{author.avatar}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{author.name}</div>
                      <div style={{ fontSize: 11, color: COLORS.muted }}>{author.ville}</div>
                    </div>
                    {post.type === "mission" && <span style={{ background: "#ef444420", color: COLORS.red, borderRadius: 8, padding: "3px 8px", fontSize: 11, fontWeight: 700 }}>🚨 MISSION</span>}
                  </div>
                  {post.content && <p style={{ margin: "0 0 10px", fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{post.content}</p>}
                  {post.images?.length > 0 && (
                    <div style={{ display: "grid", gridTemplateColumns: post.images.length === 1 ? "1fr" : "1fr 1fr", gap: 4, marginBottom: 12, borderRadius: 12, overflow: "hidden" }}>
                      {post.images.map((img, i) => (
                        <img key={i} src={img} alt="" style={{ width: "100%", height: post.images.length === 1 ? 220 : 130, objectFit: "cover", cursor: "pointer", display: "block" }} onClick={() => setLightbox(img)} />
                      ))}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 16, borderTop: `1px solid ${COLORS.cardBorder}`, paddingTop: 10 }}>
                    <button style={{ background: "none", border: "none", color: liked ? COLORS.accent : COLORS.muted, fontFamily: FONT, fontSize: 13, cursor: "pointer", fontWeight: liked ? 700 : 400 }} onClick={() => toggleLike(post.id, post.likes || [])}>
                      ⚡ {(post.likes || []).length}
                    </button>
                    <button style={{ background: "none", border: "none", color: COLORS.muted, fontFamily: FONT, fontSize: 13, cursor: "pointer" }}>
                      💬 {(post.comments || []).length}
                    </button>
                  </div>
                  {(post.comments || []).map((c, i) => (
                    <div key={i} style={{ background: "#1e2d4560", borderRadius: 10, padding: "8px 12px", marginTop: 8, fontSize: 13 }}>
                      <span style={{ fontWeight: 700, color: COLORS.accent }}>{users.find(u => u.id === c.userId)?.name} </span>
                      <span>{c.text}</span>
                    </div>
                  ))}
                  <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                    <input style={{ ...S.input, flex: 1, padding: "8px 12px", fontSize: 13 }} placeholder="Commenter..." value={commentInputs[post.id] || ""} onChange={e => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })} onKeyDown={e => e.key === "Enter" && submitComment(post.id)} />
                    <button style={{ ...S.btn, padding: "8px 12px", fontSize: 12 }} onClick={() => submitComment(post.id)}>→</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "membres" && (
          <div style={{ padding: 14 }}>
            <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 800 }}>Membres</h3>
            {users.filter(u => u.approved).map(u => (
              <div key={u.id} style={{ ...S.card, display: "flex", alignItems: "center", gap: 12, cursor: "pointer" }} onClick={() => setViewProfile(u)}>
                <div style={S.avatar(u.role === "admin" ? COLORS.accent : COLORS.blue)}>{u.avatar}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{u.name}</div>
                  <div style={{ fontSize: 12, color: COLORS.accent }}>{u.specialite}</div>
                  <div style={{ fontSize: 11, color: COLORS.muted }}>📍 {u.ville}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "messages" && !chatWith && (
          <div style={{ padding: 14 }}>
            <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 800 }}>Messages</h3>
            {approvedUsers.map(u => (
              <div key={u.id} style={{ ...S.card, display: "flex", alignItems: "center", gap: 12, cursor: "pointer" }} onClick={() => openChat(u)}>
                <div style={S.avatar(COLORS.blue)}>{u.avatar}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{u.name}</div>
                  <div style={{ fontSize: 12, color: COLORS.muted }}>{u.specialite}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "messages" && chatWith && (
          <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 130px)" }}>
            <div style={{ background: COLORS.card, borderBottom: `1px solid ${COLORS.cardBorder}`, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ cursor: "pointer", color: COLORS.accent, fontSize: 22 }} onClick={() => setChatWith(null)}>←</span>
              <div style={S.avatar(COLORS.blue)}>{chatWith.avatar}</div>
              <div style={{ fontWeight: 700 }}>{chatWith.name}</div>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
              {messages.map((m, i) => {
                const mine = m.from === user.uid;
                return (
                  <div key={i} style={{ display: "flex", justifyContent: mine ? "flex-end" : "flex-start" }}>
                    <div style={{ background: mine ? COLORS.accent : COLORS.card, color: mine ? "#0a0f1e" : COLORS.text, borderRadius: 16, padding: "10px 14px", maxWidth: "75%", fontSize: 14, border: mine ? "none" : `1px solid ${COLORS.cardBorder}` }}>
                      {m.text}
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ padding: 12, borderTop: `1px solid ${COLORS.cardBorder}`, display: "flex", gap: 8 }}>
              <input style={{ ...S.input, flex: 1 }} placeholder="Message..." value={newMsg} onChange={e => setNewMsg(e.target.value)} onKeyDown={e => e.key === "Enter" && sendMessage()} />
              <button style={{ ...S.btn, padding: "10px 16px" }} onClick={sendMessage}>➤</button>
            </div>
          </div>
        )}

        {activeTab === "admin" && profile.role === "admin" && (
          <div style={{ padding: 14 }}>
            <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 800 }}>⚙️ Administration</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
              <div style={{ ...S.card, textAlign: "center", margin: 0 }}>
                <div style={{ fontSize: 24, fontWeight: 900, color: COLORS.green }}>{users.filter(u => u.approved).length}</div>
                <div style={{ fontSize: 11, color: COLORS.muted }}>Membres actifs</div>
              </div>
              <div style={{ ...S.card, textAlign: "center", margin: 0 }}>
                <div style={{ fontSize: 24, fontWeight: 900, color: COLORS.accent }}>{posts.length}</div>
                <div style={{ fontSize: 11, color: COLORS.muted }}>Publications</div>
              </div>
            </div>
            <div style={S.card}>
              <div style={{ fontWeight: 800, marginBottom: 6 }}>📦 Mise à jour de l'app</div>
              <div style={{ fontSize: 12, color: COLORS.muted, lineHeight: 1.5, marginBottom: 10 }}>
                Publie la dernière version construite par GitHub Actions. Les téléphones verront une proposition de mise à jour.
              </div>
              {ghRelease ? (
                <>
                  <div style={{ fontSize: 13, marginBottom: 10 }}>
                    Version <strong style={{ color: COLORS.accent }}>{ghRelease.latestVersionName}</strong> prête
                  </div>
                  <button style={{ ...S.btn, width: "100%", background: COLORS.green }} onClick={publishRelease} disabled={publishing}>
                    {publishing ? "Publication..." : "Publier cette version"}
                  </button>
                </>
              ) : (
                <button style={{ ...S.btnOutline, width: "100%" }} onClick={checkRelease}>
                  Vérifier la dernière release GitHub
                </button>
              )}
            </div>

            <h4 style={{ color: COLORS.muted, fontSize: 12, textTransform: "uppercase", letterSpacing: 1, margin: "0 0 10px" }}>En attente</h4>
            {pendingUsers.length === 0 && <p style={{ color: COLORS.muted, fontSize: 13 }}>Aucune demande. ✅</p>}
            {pendingUsers.map(u => (
              <div key={u.id} style={S.card}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <div style={S.avatar("#64748b")}>{u.avatar}</div>
                  <div>
                    <div style={{ fontWeight: 700 }}>{u.name}</div>
                    <div style={{ fontSize: 12, color: COLORS.muted }}>{u.ville} · {u.specialite}</div>
                  </div>
                </div>
                <button style={{ ...S.btn, width: "100%", background: COLORS.green }} onClick={() => approveUser(u.id)}>✅ Approuver</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 480, background: COLORS.card, borderTop: `1px solid ${COLORS.cardBorder}`, display: "flex", zIndex: 10 }}>
        {[
          { id: "feed", icon: "🏠", label: "Accueil" },
          { id: "membres", icon: "👷", label: "Membres" },
          { id: "messages", icon: "💬", label: "Messages" },
          ...(profile.role === "admin" ? [{ id: "admin", icon: "⚙️", label: "Admin" }] : []),
        ].map(tab => (
          <button key={tab.id} style={S.tab(activeTab === tab.id)} onClick={() => { setActiveTab(tab.id); setChatWith(null); }}>
            <div style={{ fontSize: 18 }}>{tab.icon}</div>
            <div style={{ marginTop: 2 }}>{tab.label}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function LoginPage({ S, loginData, setLoginData, registerData, setRegisterData, handleLogin, handleGoogle, handleRegister, notification }) {
  const [page, setPage] = useState("login");
  return (
    <div style={{ ...S.app, padding: 24, display: "flex", flexDirection: "column", justifyContent: "center", minHeight: "100vh" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800;900&display=swap');`}</style>
      {notification && <Notif n={notification} />}
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div style={{ fontSize: 48 }}>⚡</div>
        <h1 style={{ fontSize: 26, fontWeight: 900, margin: 0, color: "#f59e0b" }}>ElecBurkina</h1>
        <p style={{ color: "#94a3b8", fontSize: 13, margin: "4px 0 0" }}>Réseau des Électriciens du Burkina Faso</p>
      </div>
      {page === "login" ? (
        <div style={S.card}>
          <input style={{ ...S.input, marginBottom: 10 }} placeholder="Email" value={loginData.email} onChange={e => setLoginData({ ...loginData, email: e.target.value })} />
          <input style={{ ...S.input, marginBottom: 16 }} placeholder="Mot de passe" type="password" value={loginData.password} onChange={e => setLoginData({ ...loginData, password: e.target.value })} onKeyDown={e => e.key === "Enter" && handleLogin()} />
          <button style={{ ...S.btn, width: "100%", marginBottom: 10 }} onClick={handleLogin}>Se connecter</button>
          <button style={{ ...S.btnOutline, width: "100%", marginBottom: 16 }} onClick={handleGoogle}>🌐 Continuer avec Google</button>
          <div style={{ textAlign: "center" }}>
            <span style={{ color: "#94a3b8", fontSize: 13 }}>Pas encore membre ? </span>
            <span style={{ color: "#f59e0b", fontSize: 13, cursor: "pointer", fontWeight: 700 }} onClick={() => setPage("register")}>S'inscrire</span>
          </div>
        </div>
      ) : (
        <div style={S.card}>
          <span style={{ cursor: "pointer", color: "#f59e0b", fontSize: 14, display: "block", marginBottom: 12 }} onClick={() => setPage("login")}>← Retour</span>
          {[["Nom complet","name","text"],["Ville","ville","text"],["Spécialité","specialite","text"],["Email","email","email"],["Mot de passe","password","password"]].map(([label, key, type]) => (
            <div key={key} style={{ marginBottom: 10 }}>
              <input style={S.input} type={type} placeholder={label} value={registerData[key]} onChange={e => setRegisterData({ ...registerData, [key]: e.target.value })} />
            </div>
          ))}
          <button style={{ ...S.btn, width: "100%" }} onClick={handleRegister}>Envoyer la demande</button>
        </div>
      )}
    </div>
  );
}

function Notif({ n }) {
  return (
    <div style={{ position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)", zIndex: 999, background: n.type === "error" ? "#ef4444" : "#22c55e", color: "#fff", borderRadius: 12, padding: "10px 20px", fontSize: 13, fontWeight: 700, boxShadow: "0 4px 20px rgba(0,0,0,0.4)", fontFamily: "'Sora', sans-serif", whiteSpace: "nowrap" }}>
      {n.msg}
    </div>
  );
}

function UpdateModal({ info, onDownload, onLater }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "#000000cc", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ background: "#111827", border: "1px solid #1e2d45", borderRadius: 18, padding: 24, maxWidth: 360, width: "100%", fontFamily: "'Sora', sans-serif", color: "#f1f5f9", boxShadow: "0 10px 40px rgba(0,0,0,0.6)" }}>
        <div style={{ fontSize: 38, textAlign: "center" }}>⬆️</div>
        <h3 style={{ textAlign: "center", margin: "8px 0 4px", color: "#f59e0b", fontSize: 20 }}>Nouvelle version</h3>
        <p style={{ textAlign: "center", color: "#94a3b8", fontSize: 13, margin: "0 0 14px" }}>
          ElecBurkina {info.latestVersionName} est disponible.
        </p>
        {info.notes && (
          <p style={{ background: "#1e2d4560", borderRadius: 10, padding: "10px 12px", fontSize: 12, color: "#cbd5e1", lineHeight: 1.5, margin: "0 0 14px", whiteSpace: "pre-wrap" }}>
            {info.notes}
          </p>
        )}
        <button style={{ width: "100%", background: "#f59e0b", color: "#0a0f1e", border: "none", borderRadius: 10, padding: "12px 20px", fontFamily: "'Sora', sans-serif", fontWeight: 800, fontSize: 14, cursor: "pointer" }} onClick={onDownload}>
          Télécharger la mise à jour
        </button>
        {!info.mandatory && (
          <button style={{ width: "100%", background: "transparent", color: "#94a3b8", border: "none", padding: "12px 20px", fontFamily: "'Sora', sans-serif", fontWeight: 600, fontSize: 13, cursor: "pointer" }} onClick={onLater}>
            Plus tard
          </button>
        )}
      </div>
    </div>
  );
}
