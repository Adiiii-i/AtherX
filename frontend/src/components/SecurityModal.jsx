import { X, Lock, Hash, Eye, Server, Flame, Shield } from 'lucide-react';

const SECTIONS = [
  {
    icon: Lock,
    title: 'AES-256-GCM Encryption',
    color: 'text-sand-400',
    desc: 'Messages are encrypted in your browser using AES-256-GCM via the Web Crypto API with a fresh 96-bit IV per message.',
  },
  {
    icon: Hash,
    title: 'Key in the Link',
    color: 'text-sand-400',
    desc: 'The symmetric key is placed in the URL hash fragment (#key=...). Browsers do not include hash fragments in HTTP requests to the server.',
  },
  {
    icon: Server,
    title: 'Stateless Ciphertext Relay',
    color: 'text-sand-400',
    desc: 'The Node.js relay forwards encrypted payloads between connected sockets without persisting message text. It still observes room IDs, timestamps, ciphertext size, and client IPs for rate limiting.',
  },
  {
    icon: Flame,
    title: 'Ephemeral Rooms',
    color: 'text-sand-400',
    desc: 'Room state expires after the selected TTL or when all participants disconnect.',
  },
  {
    icon: Eye,
    title: 'No Accounts Required',
    color: 'text-sand-600',
    desc: 'Rooms use generated 6-character codes and random animal/adjective labels with no user registration.',
  },
  {
    icon: Shield,
    title: 'Client-Side Verification',
    color: 'text-sand-400',
    desc: 'Encryption and decryption run in browser JavaScript (frontend/src/utils/crypto.js), assuming you trust the host serving the frontend bundle.',
  },
];

export default function SecurityModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 glass rounded-2xl p-6 max-w-lg w-full max-h-[85dvh] overflow-y-auto animate-scale-in">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-sand-100 flex items-center gap-2">
            <Shield className="h-5 w-5 text-sand-400" />
            How Your Chat is Protected
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-sand-700/60 hover:text-sand-400 hover:bg-burgundy-900/40 transition-colors"
            id="close-security-modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5">
          {SECTIONS.map((s, i) => (
            <div
              key={s.title}
              className="flex gap-3 animate-slide-up"
              style={{ animationDelay: `${i * 0.07}s` }}
            >
              <div className={`mt-0.5 flex-shrink-0 ${s.color}`}>
                <s.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-sand-300 mb-1">{s.title}</h3>
                <p className="text-xs text-sand-700/60 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-xl bg-burgundy-950/20 border border-sand-400/10 px-4 py-3">
          <p className="text-xs text-sand-700/60 leading-relaxed">
            <strong>Boundary:</strong> The relay cannot read encrypted message contents, but it still sees room metadata and IP addresses, and there is no out-of-band key rotation or identity verification.
          </p>
        </div>
      </div>
    </div>
  );
}
