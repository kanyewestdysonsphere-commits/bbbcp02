"""Mail: SMTP by env; dev: files in data/outbox/. Plain text, Romanian, no tracking."""
from .config import *


# ---------------------------------------------------------------- mail (SMTP by env; dev: files in data/outbox/)
SIGN = ("\n\n—\nLegalConsult.md\n"
        "Primiți acest mesaj pentru că v-ați autentificat cu această adresă. Mesajul nu conține imagini sau linkuri de urmărire.")
TEMPLATES = {
    "otp": ("Codul dvs. de intrare: {code}",
            "Bună ziua,\n\nCodul pentru intrarea în contul LegalConsult.md este:\n\n    {code}\n\n"
            "Codul este valabil 10 minute și se folosește o singură dată.\n"
            "Dacă nu ați cerut dvs. acest cod, ignorați mesajul: fără cod nu intră nimeni în cont."),
    "validated": ("Răspunsul pentru {case} a fost verificat",
                  "Bună ziua,\n\nConsultantul a verificat răspunsul pentru solicitarea {case}.\n"
                  "Îl găsiți în contul dvs.{where}.\n\nDacă aveți întrebări, răspundeți din cont, la aceeași solicitare."),
    "owner_case": ("Solicitare nouă: {case}",
                   "A sosit o solicitare: {case} ({kind}).\nO găsiți în cabinetul de administrare{where}."),
    "owner_message": ("Mesaj de la beneficiar: {case}",
                      "Beneficiarul a scris la consultația {case}.\nMesajul este în cabinetul de administrare{where}."),
    "message": ("Mesaj nou pentru {case}",
                "Bună ziua,\n\nConsultantul v-a scris la solicitarea {case}.\nMesajul este în contul dvs.{where}."),
}


class Mailer:
    """send(to, event, **values). Plain text, Romanian, no tracking. Runs in a background thread unless sync."""
    sync = False

    def render(self, to, event, **v):
        v.setdefault("where", f": {PUBLIC_URL}/cont.html" if PUBLIC_URL else "")
        subj, body = TEMPLATES[event]
        m = EmailMessage()
        m["From"], m["To"], m["Subject"] = MAIL_FROM, to, subj.format(**v)
        m["Date"], m["Message-ID"] = formatdate(localtime=False), make_msgid(domain=(MAIL_FROM.rsplit("@", 1)[-1].strip("> ") or "localhost"))
        m["Auto-Submitted"] = "auto-generated"
        m.set_content(body.format(**v) + ("" if event.startswith("owner_") else SIGN))
        return m

    def send(self, to, event, **v):
        m = self.render(to, event, **v)
        if self.sync:
            return self._deliver(m, event)
        threading.Thread(target=self._deliver, args=(m, event), daemon=True).start()

    def _deliver(self, m, event):
        try:
            if SMTP_HOST:
                ctx = ssl.create_default_context()
                cls = smtplib.SMTP_SSL if SMTP_TLS == "ssl" else smtplib.SMTP
                kw = {"context": ctx} if SMTP_TLS == "ssl" else {}
                with cls(SMTP_HOST, SMTP_PORT, timeout=20, **kw) as s:
                    if SMTP_TLS == "starttls":
                        s.starttls(context=ctx)
                    if SMTP_USER:
                        s.login(SMTP_USER, SMTP_PASS)
                    s.send_message(m)
                via = "smtp"
            else:
                box = DATA / "outbox"
                box.mkdir(exist_ok=True, mode=0o700)
                f = box / f"{datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%f')}-{event}-{secrets.token_hex(3)}.eml"
                f.write_bytes(bytes(m))
                f.chmod(0o600)
                via = "outbox"
            log("mail", event=event, via=via)
            return True
        except Exception as e:
            log("mail_error", event=event, type=type(e).__name__)
            return False


mailer = Mailer()
