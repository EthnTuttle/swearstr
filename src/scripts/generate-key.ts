import { generateSecretKey, getPublicKey } from 'nostr-tools/pure'
import * as nip19 from 'nostr-tools/nip19'

const sk = generateSecretKey()
const pk = getPublicKey(sk)

const skHex = Array.from(sk).map(b => b.toString(16).padStart(2, '0')).join('')

console.log('=== swearstr keypair ===')
console.log('')
console.log('Private key (hex) — add this to your .env as BOT_PRIVATE_KEY:')
console.log(skHex)
console.log('')
console.log('Private key (nsec):')
console.log(nip19.nsecEncode(sk))
console.log('')
console.log('Public key (hex):')
console.log(pk)
console.log('')
console.log('Public key (npub):')
console.log(nip19.npubEncode(pk))
console.log('')
console.log('⚠️  Save these! The private key cannot be recovered.')
