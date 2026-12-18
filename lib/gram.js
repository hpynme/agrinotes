import { TelegramClient, Api } from "telegram";
import { StringSession } from "telegram/sessions";
import { computeCheck } from "telegram/Password";
import bigInt from "big-integer";
const mk = (cfg, sess) => { const c = new TelegramClient(new StringSession(sess ?? cfg.session ?? ""), Number(cfg.api.id), cfg.api.hash, { connectionRetries: 3, autoReconnect: false, deviceModel: "Web", appVersion: "1.0" }); c.setLogLevel("none"); return c; };
const using = async (cfg, sess, fn) => { const c = mk(cfg, sess); await c.connect(); try { return await fn(c); } finally { try { await c.disconnect(); } catch {} try { await c.destroy(); } catch {} } };
const compact = e => { const ch = e.className === "Channel"; return { k: (ch ? "c" : "h") + e.id, t: ch ? "c" : "h", id: String(e.id), hash: ch ? String(e.accessHash) : "", title: e.title || e.username || String(e.id), un: e.username || "" }; };
const canPost = e => !(e.left || e.deactivated) && (e.className === "Channel" ? (e.broadcast ? (e.creator || e.adminRights?.postMessages) : (e.creator || e.adminRights || !e.defaultBannedRights?.sendMessages)) : !e.defaultBannedRights?.sendMessages || e.creator);
const peer = t => t.t === "c" ? new Api.InputPeerChannel({ channelId: bigInt(t.id), accessHash: bigInt(t.hash) }) : new Api.InputPeerChat({ chatId: bigInt(t.id) });
export const why = e => { const m = String(e?.errorMessage || e?.message || ""); if (/CHAT_WRITE_FORBIDDEN|USER_BANNED_IN_CHANNEL|CHAT_SEND_/.test(m)) return "এখানে পোস্ট করার অনুমতি নেই"; if (/CHANNEL_PRIVATE|CHAT_INVALID|PEER_ID_INVALID/.test(m)) return "চ্যাটটা পাওয়া যায়নি বা সেখানে আর নেই"; if (/SLOWMODE_WAIT/.test(m)) return "Slow mode চালু"; if (/FLOOD/.test(m)) return "Telegram সাময়িক থামিয়েছে"; if (/FORWARDS_RESTRICTED|NOFORWARDS/.test(m)) return "ফরোয়ার্ড বন্ধ"; return m.slice(0, 60) || "অজানা সমস্যা"; };

export const login = {
  async sendCode(cfg, phone) { return using(cfg, "", async c => { const r = await c.sendCode({ apiId: Number(cfg.api.id), apiHash: cfg.api.hash }, phone); return { hash: r.phoneCodeHash, sess: c.session.save() }; }); },
  async verify(cfg, lg, code, password) {
    return using(cfg, lg.sess, async c => {
      try { if (code) await c.invoke(new Api.auth.SignIn({ phoneNumber: lg.phone, phoneCodeHash: lg.hash, phoneCode: String(code).replace(/\s/g, "") })); else throw { errorMessage: "SESSION_PASSWORD_NEEDED" }; }
      catch (e) { if (e.errorMessage !== "SESSION_PASSWORD_NEEDED") throw e; if (!password) return { need2fa: true, sess: c.session.save() }; }
      if (password) { const p = await c.invoke(new Api.account.GetPassword()); await c.invoke(new Api.auth.CheckPassword({ password: await computeCheck(p, password) })); }
      const me = await c.getMe(); return { session: c.session.save(), me: { name: [me.firstName, me.lastName].filter(Boolean).join(" "), username: me.username || "" } };
    });
  },
};
export const gram = {
  async mapMessages(cfg, start, end) { return using(cfg, null, async c => { const bot = await c.getEntity(cfg.botUser); const ms = await c.getMessages(bot, { limit: 100 }); return ms.filter(m => m.out && m.date >= start - 2 && m.date <= end + 6).map(m => m.id).sort((a, b) => a - b); }); },
  async lookup(cfg, str) {
    const un = str.trim().replace(/^https?:\/\/t\.me\//i, "").replace(/^@/, "").split(/[/?]/)[0]; if (!/^[A-Za-z0-9_]{4,32}$/.test(un)) return null;
    return using(cfg, null, async c => { try { const e = await c.getEntity(un); return e.className === "User" ? null : compact(e); } catch { return null; } });
  },
  async linkSource(cfg, link) {
    const m = /t\.me\/(c\/(\d+)|([A-Za-z0-9_]{4,32}))\/(\d+)/i.exec(link); if (!m) return null; const msg = Number(m[4]);
    return using(cfg, null, async c => { try {
      let e; if (m[2]) { await c.getDialogs({ limit: 400 }); e = await c.getEntity(new Api.PeerChannel({ channelId: bigInt(m[2]) })); } else e = await c.getEntity(m[3]);
      if (e.className !== "Channel") return null; const r = await c.getMessages(e, { ids: msg }); if (!r?.[0]?.id) return null;
      return { t: "c", id: String(e.id), hash: String(e.accessHash), msg, title: e.title || e.username || String(e.id) };
    } catch { return null; } });
  },
  async dialogs(cfg) { return using(cfg, null, async c => { const ds = await c.getDialogs({ limit: 400 }); return ds.filter(d => (d.isChannel || d.isGroup) && d.entity && canPost(d.entity)).map(d => compact(d.entity)); }); },
  async open(cfg) {
    const c = mk(cfg); await c.connect(); const bot = await c.getInputEntity(await c.getEntity(cfg.botUser));
    return {
      async send(ids, t, o = {}) { await c.invoke(new Api.messages.ForwardMessages({ fromPeer: o.from ? peer(o.from) : bot, id: ids, randomId: ids.map(() => bigInt(Math.floor(Math.random() * 2 ** 50) + 1)), toPeer: peer(t), dropAuthor: !!o.drop })); },
      async close() { try { await c.disconnect(); } catch {} try { await c.destroy(); } catch {} },
    };
  },
};
