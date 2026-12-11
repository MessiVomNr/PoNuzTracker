import DraftBotGuide from "./DraftBotGuide";
import {defaultPlayerName,getPlayerProfile} from "../utils/playerProfile";
import {friendlyError} from "../utils/friendlyError";
// src/versus/VersusHome.jsx
import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createRoom, joinRoom, getStoredPlayerId, renameRoom } from "./versusService";
import RecentVersusRoomsPanel from "./recentVersusRoomsPanel";
import { upsertRecentVersusRoom, removeRecentVersusRoom } from "./recentVersusRooms";
import { db,ensureAnonAuth } from "../firebase";
import { doc, runTransaction, getDoc } from "firebase/firestore";

export default function VersusHome() {
  const nav = useNavigate();

  const [name, setName] = useState(() => defaultPlayerName());
  const [lobbyTitle,setLobbyTitle]=useState("");
  const [modal,setModal]=useState(null),[editTitle,setEditTitle]=useState(""),[modalBusy,setModalBusy]=useState(false),[modalError,setModalError]=useState("");
  const dialogRef=useRef(null);
  useEffect(()=>{const d=dialogRef.current;if(modal&&d&&!d.open)d.showModal();else if(!modal&&d?.open)d.close();},[modal]);
  const [roomId, setRoomId] = useState("");
  const [err, setErr] = useState("");
  useEffect(()=>{const update=()=>setName(defaultPlayerName());window.addEventListener("pnt-profile-changed",update);return()=>window.removeEventListener("pnt-profile-changed",update);},[]);
  const [hostMap, setHostMap] = useState({});

  useEffect(() => {
    document.body.classList.add("versus-page");

    return () => {
      document.body.classList.remove("versus-page");
    };
  }, []);

  function normName(v) {
    return String(v || "").trim() || "Spieler";
  }

  function normRoomId(v) {
    return String(v || "").trim().toUpperCase();
  }

  function getSessionPlayerIdForRoom(rid) {
    const key = `versus_player_${rid}`;
    return sessionStorage.getItem(key) || "";
  }

  async function saveRecentRoom(rid) {
    try {
      await ensureAnonAuth();
      const snap = await getDoc(doc(db, "versusRooms", rid));
      const data = snap.exists() ? snap.data() : null;
      const title = String(data?.title || data?.roomTitle || "").trim();

      upsertRecentVersusRoom({
        roomId: rid,
        title,
        lastSeenAt: Date.now(),
      });
    } catch {
      upsertRecentVersusRoom({
        roomId: rid,
        title: "",
        lastSeenAt: Date.now(),
      });
    }
  }

  async function onCreate() {
    setErr("");

    try {
      const displayName = normName(name);
      const res = await createRoom({displayName,title:lobbyTitle,avatar:getPlayerProfile().avatar});

      const rid = normRoomId(res.roomId);
      const pid = String(res.playerId || "");

      sessionStorage.setItem(`versus_player_${rid}`, pid);

      await saveRecentRoom(rid);

      nav(`/versus/${rid}`);
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  async function onJoin() {
    setErr("");

    try {
      const displayName = normName(name);
      const rid = normRoomId(roomId);

      if (!rid) {
        setErr("Bitte eine Room-ID eingeben.");
        return;
      }

      const res = await joinRoom(rid, {displayName,avatar:getPlayerProfile().avatar});

      const finalRid = normRoomId(res.roomId);
      const pid = String(res.playerId || "");

      sessionStorage.setItem(`versus_player_${finalRid}`, pid);

      await saveRecentRoom(finalRid);

      nav(`/versus/${finalRid}`);
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  async function reconnectToRoom(roomIdFromList) {
    setErr("");

    const rid = normRoomId(roomIdFromList);
    if (!rid) return;

    const oldPid = getStoredPlayerId(rid);
    if (oldPid) {
      sessionStorage.setItem(`versus_player_${rid}`, oldPid);
    }

    try {
      const snap = await getDoc(doc(db, "versusRooms", rid));

      if (!snap.exists()) {
        setErr("Lobby nicht gefunden oder bereits gelöscht.");
        return;
      }

      await saveRecentRoom(rid);

      nav(`/versus/${rid}`);
    } catch (e) {
      setErr(friendlyError(e,"Die erneute Verbindung zur Lobby ist fehlgeschlagen."));
    }
  }

  async function isHostOfRoom(roomIdFromList) {
    const rid = normRoomId(roomIdFromList);
    if (!rid) return false;

    const myPid = getSessionPlayerIdForRoom(rid)||getStoredPlayerId(rid);
    if (!myPid) return false;

    try {
      const snap = await getDoc(doc(db, "versusRooms", rid));
      if (!snap.exists()) return false;

      const data = snap.data() || {};
      return String(data?.hostPlayerId || "") === String(myPid);
    } catch {
      return false;
    }
  }

  async function deleteLobby(roomIdFromList,title) {
    setErr("");

    const rid = normRoomId(roomIdFromList);
    if (!rid) return;

    const okHost = await isHostOfRoom(rid);

    if (!okHost) {
      setErr("Du kannst diese Lobby nicht löschen, weil du nicht als Host gespeichert bist.");
      return;
    }

    setModalError("");setModal({kind:"delete",rid,title});
  }
  async function confirmModal(){
    if(!modal||modalBusy)return;const rid=modal.rid;setModalBusy(true);setModalError("");
    try{if(!await isHostOfRoom(rid))throw Error("Nur der Host darf diese Lobby ändern.");
      if(modal.kind==="rename"){await renameRoom(rid,getSessionPlayerIdForRoom(rid)||getStoredPlayerId(rid),editTitle);await saveRecentRoom(rid);}
      else{const ref=doc(db,"versusRooms",rid),pid=getSessionPlayerIdForRoom(rid)||getStoredPlayerId(rid);await runTransaction(db,async tx=>{const snap=await tx.get(ref);if(snap.exists()){if(snap.data().hostPlayerId!==pid)throw Error("Nur der Host darf die Lobby löschen.");tx.delete(ref);}});removeRecentVersusRoom(rid);}
      setModal(null);
    }catch(e){setModalError(friendlyError(e,"Aktion fehlgeschlagen."));}finally{setModalBusy(false);}
  }
  function openRename(rid,title){setEditTitle(title||"");setModalError("");setModal({kind:"rename",rid});}
  async function ensureHostFlag(rid) {
    const id = normRoomId(rid);
    if (!id) return false;

    if (Object.prototype.hasOwnProperty.call(hostMap, id)) {
      return hostMap[id];
    }

    const ok = await isHostOfRoom(id);
    setHostMap((prev) => ({ ...prev, [id]: ok }));

    return ok;
  }

  return (
    <div
      className="pnt-page pnt-center-page versus-home-page"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(5, 8, 18, 0.62), rgba(5, 8, 18, 0.82)), url('/backgrounds/draft_background.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed",
      }}
    >
      <style>{`
        .versus-home-page .pnt-button,
        .versus-home-page .pnt-back-button {
          border-radius: 8px !important;
          font-weight: 950;
        }

        .versus-home-page .pnt-back-button {
          padding: 10px 18px !important;
          min-height: 0 !important;
          background: rgba(8, 14, 28, 0.58) !important;
          border: 1px solid rgba(140, 165, 210, 0.42) !important;
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.20) !important;
        }

        .versus-home-page .pnt-button {
          min-height: 42px;
          padding: 10px 18px;
          background:
            linear-gradient(135deg, rgba(70, 105, 165, 0.18), rgba(28, 42, 74, 0.16)),
            rgba(7, 12, 26, 0.54);
          border: 1px solid rgba(120, 155, 220, 0.42);
          box-shadow:
            0 10px 22px rgba(0, 0, 0, 0.18),
            inset 0 1px 0 rgba(255, 255, 255, 0.08);
        }

        .versus-home-page .pnt-button:hover,
        .versus-home-page .pnt-button:focus-visible,
        .versus-home-page .pnt-back-button:hover,
        .versus-home-page .pnt-back-button:focus-visible {
          transform: translateY(-2px);
          border-color: rgba(165, 195, 255, 0.62) !important;
          box-shadow:
            0 14px 28px rgba(0, 0, 0, 0.24),
            0 0 18px rgba(120, 165, 255, 0.12),
            inset 0 1px 0 rgba(255, 255, 255, 0.12);
          outline: none;
        }

        .versus-home-page .versus-home-wide-button {
          min-height: 50px;
          border-radius: 8px !important;
        }

        .versus-home-page .pnt-button-danger,
        .versus-home-page .pnt-alert-error + .pnt-button-danger {
          border-radius: 8px !important;
        }
      `}</style>

      <div className="pnt-panel pnt-panel-with-top-button versus-home-panel">
        <button
          type="button"
          className="pnt-back-button"
          style={{
            borderRadius: 8,
            padding: "10px 18px",
            minHeight: 0,
            background: "rgba(8, 14, 28, 0.58)",
            border: "1px solid rgba(140, 165, 210, 0.42)",
            boxShadow: "0 10px 24px rgba(0, 0, 0, 0.20)",
          }}
          onClick={() => nav("/")}
        >
          Zur Startseite
        </button>

        <header className="versus-home-header">
          <span className="pnt-kicker">Draft & Versus</span>
          <h1 className="pnt-title">Versus</h1>
          <div style={{margin:"12px 0"}}><DraftBotGuide/></div>
          <p className="pnt-subtitle">
            Erstelle eine neue Lobby oder tritt einem bestehenden Draft-Room bei.
          </p>
        </header>

        <div className="versus-home-layout">
          <section className="pnt-card pnt-card-primary versus-home-main-card">
            <div className="versus-home-section-head">
              <span>01</span>
              <div>
                <h2 className="pnt-section-title">Neue Lobby</h2>
                <p className="pnt-section-text">
                  Starte einen neuen Versus-Draft und teile den Raumcode mit deinen Mitspielern.
                </p>
              </div>
            </div>

            <label className="pnt-label">
              <span>Dein Name</span>
              <input
                className="pnt-input"
                value={name}
                onChange={(e) => {
                  const v = e.target.value;
                  setName(v);
                  // This room name does not change the global profile.
                }}
              />
            </label>

            <label className="pnt-label"><span>Lobbyname (optional)</span><input className="pnt-input" maxLength={60} value={lobbyTitle} onChange={e=>setLobbyTitle(e.target.value)} placeholder="z. B. Gen 5 BST-Draft"/></label>
            <button
              type="button"
              className="pnt-button pnt-button-primary versus-home-wide-button"
              onClick={onCreate}
            >
              Room erstellen
            </button>
          </section>

          <section className="pnt-card versus-home-main-card">
            <div className="versus-home-section-head">
              <span>02</span>
              <div>
                <h2 className="pnt-section-title">Room beitreten</h2>
                <p className="pnt-section-text">
                  Gib den Code einer vorhandenen Lobby ein und steige direkt wieder ein.
                </p>
              </div>
            </div>

            <label className="pnt-label">
              <span>Room-ID</span>
              <input
                className="pnt-input versus-home-room-input"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                placeholder="z.B. ABCD12"
              />
            </label>

            <button
              type="button"
              className="pnt-button versus-home-wide-button"
              onClick={onJoin}
            >
              Beitreten
            </button>
          </section>

          <section className="pnt-card versus-home-recent-card">
            <div className="versus-home-section-head">
              <span>03</span>
              <div>
                <h2 className="pnt-section-title">Letzte Lobbys</h2>
                <p className="pnt-section-text">
                  Springe schnell zurück in deine zuletzt geöffneten Versus-Räume.
                </p>
              </div>
            </div>

            <RecentVersusRoomsPanel
              onReconnect={(rid) => reconnectToRoom(rid)}
              onDeleteRoom={deleteLobby}
              onRenameRoom={openRename}
              canDeleteRoom={(rid) => {
                const id = normRoomId(rid);
                if (!id) return false;

                if (!Object.prototype.hasOwnProperty.call(hostMap, id)) {
                  ensureHostFlag(id);
                  return false;
                }

                return !!hostMap[id];
              }}
            />
          </section>
        </div>

        {err && (
          <div className="pnt-alert pnt-alert-error versus-home-alert">
            {err}
          </div>
        )}
      </div>
      <dialog ref={dialogRef} className="versus-room-dialog" onCancel={e=>{e.preventDefault();if(!modalBusy)setModal(null);}} aria-labelledby="room-dialog-title">
        {modal&&<><h2 id="room-dialog-title">{modal.kind==="delete"?"Lobby löschen?":"Lobby umbenennen"}</h2><p>{modal.kind==="delete"?"Die Lobby "+(modal.title?modal.title+" ("+modal.rid+")":modal.rid)+" wird dauerhaft gelöscht.":"Raumcode: "+modal.rid}</p>{modal.kind==="rename"&&<input autoFocus className="pnt-input" aria-label="Lobbyname" maxLength={60} value={editTitle} onChange={e=>setEditTitle(e.target.value)}/>} {modalError&&<p role="alert">{modalError}</p>}<div className="versus-dialog-actions"><button className="pnt-button" disabled={modalBusy} onClick={()=>setModal(null)}>Abbrechen</button><button className={"pnt-button "+(modal.kind==="delete"?"pnt-button-danger":"pnt-button-primary")} disabled={modalBusy} onClick={confirmModal}>{modalBusy?"Wird gespeichert …":modal.kind==="delete"?"Lobby löschen":"Speichern"}</button></div></>}
      </dialog>
      <style>{".versus-room-dialog{background:#15243a;color:#eaf2ff;border:1px solid #456184;border-radius:16px;padding:24px;width:min(440px,calc(100vw - 32px));box-sizing:border-box;box-shadow:0 20px 70px #0009}.versus-room-dialog::backdrop{background:#020817b8;backdrop-filter:blur(4px)}.versus-room-dialog h2{margin:0 0 10px;text-shadow:none}.versus-room-dialog p{color:#bacbe1;line-height:1.5}.versus-dialog-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;margin-top:20px}"}</style>
    </div>
  );
}