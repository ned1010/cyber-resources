#encryption-hashing.py - a beginner tour of HASHING vs ENCRYPTION.
#Run it with:  .venv/bin/python encryption-hashing.py   (no sudo needed)
#
#The ONE big idea to remember:
#   HASHING     = ONE-WAY.  You can make a fingerprint, but never reverse it.
#                 Used for: storing passwords, checking a file wasn't tampered with.
#   ENCRYPTION  = TWO-WAY.  Scramble now, UNscramble later (if you have the key).
#                 Used for: keeping secrets you need to read back (messages, files).

import hashlib   # built-in: the standard hashing algorithms (MD5, SHA, ...)
import secrets   # built-in: cryptographically-secure random values (for salts/keys)
import base64    # built-in: ENCODING (NOT security!) - see Part 1.5 below


# ===========================================================================
# PART 1 - HASHING  (one-way fingerprints)
# ===========================================================================
# A hash takes ANY input and returns a fixed-length "fingerprint".
# Same input -> same hash, every time. Change ONE letter -> totally different hash.
# You CANNOT turn a hash back into the original text - that is the whole point.

message = "hello world"
#.encode() turns the text into bytes, because hashing works on bytes not str
data = message.encode()

print("=== PART 1: HASHING (one-way) ===")
print(f"Original text: {message}\n")

#MD5 - old and BROKEN for security (collisions exist). Shown only so you know it.
print(f"MD5    : {hashlib.md5(data).hexdigest()}")

#SHA-1 - also considered weak now. Avoid for new security work.
print(f"SHA-1  : {hashlib.sha1(data).hexdigest()}")

#SHA-256 - the modern, trusted default. Use THIS for general hashing.
print(f"SHA-256: {hashlib.sha256(data).hexdigest()}")

#SHA-512 - same family, bigger/longer output.
print(f"SHA-512: {hashlib.sha512(data).hexdigest()}")


# --- Proof that hashing is one-way and tiny changes matter ------------------
print("\nChange ONE letter and the whole hash changes:")
print(f"  'hello world'  -> {hashlib.sha256(b'hello world').hexdigest()[:16]}...")
print(f"  'hello worle'  -> {hashlib.sha256(b'hello worle').hexdigest()[:16]}...")


# --- Real use case: storing a password safely with a SALT -------------------
# NEVER store a raw password. Store its hash. And add a "salt" - random bytes
# mixed in - so two people with the same password get DIFFERENT hashes,
# which stops attackers using precomputed "rainbow table" lookups.
print("\n--- Hashing a password the right way (salt + SHA-256) ---")

def hash_password(password):
    salt = secrets.token_bytes(16)                 # 16 random bytes, unique per user
    #combine salt + password, then hash the result
    digest = hashlib.sha256(salt + password.encode()).hexdigest()
    return salt.hex(), digest                      # store BOTH the salt and the hash

def verify_password(password, salt_hex, expected_digest):
    salt = bytes.fromhex(salt_hex)                 # rebuild the salt we stored
    digest = hashlib.sha256(salt + password.encode()).hexdigest()
    return digest == expected_digest               # do the fingerprints match?

salt, stored = hash_password("SuperSecret123")
print(f"  stored salt : {salt}")
print(f"  stored hash : {stored}")
print(f"  login with correct password? {verify_password('SuperSecret123', salt, stored)}")
print(f"  login with WRONG   password? {verify_password('wrongpass',      salt, stored)}")


# ===========================================================================
# PART 1.5 - ENCODING vs ENCRYPTION  (a VERY common mix-up!)
# ===========================================================================
# ENCODING is NOT security. It just rewrites data into another FORMAT so it
# can travel safely (e.g. cram binary into text for email/URLs/JSON).
# There is NO key and NO secret - ANYONE can reverse it instantly.
# Base64 is the classic example people MISTAKE for encryption.
#
#   ENCODING    : data -> different FORMAT  -> reverse with NO key   (public)
#   ENCRYPTION  : data -> SCRAMBLED secret  -> reverse ONLY with key (private)
#
# Rule of thumb: if there is no key, it is NOT protecting anything.

print("\n\n=== PART 1.5: ENCODING is NOT encryption ===")

text = "hello"
#ENCODE: just a format change. Notice we pass NO key anywhere.
encoded = base64.b64encode(text.encode())
print(f"Original     : {text}")
print(f"Base64       : {encoded.decode()}")

#DECODE: anyone can undo it with one line - no password, no secret needed.
decoded = base64.b64decode(encoded).decode()
print(f"Decoded back : {decoded}   <- reversed with NO key, by anyone")

print("\nWhy it matters:")
print("  Base64 LOOKS scrambled ('aGVsbG8=') so beginners think it's 'encrypted'.")
print("  But it hides NOTHING - it's just a reformatting. Never use it to protect secrets.")
print("  (You DO often see Base64 wrapping REAL encrypted data - e.g. the Fernet")
print("   token below starts with 'gAAAA...' which is Base64 around true ciphertext.)")


# ===========================================================================
# PART 2 - ENCRYPTION & DECRYPTION  (two-way secrets)
# ===========================================================================
# Unlike hashing, encryption is REVERSIBLE - if you hold the key.
# We use the `cryptography` package and its Fernet recipe: a safe,
# beginner-friendly way to encrypt that handles all the hard parts for you.
from cryptography.fernet import Fernet

print("\n\n=== PART 2: ENCRYPTION (two-way, symmetric) ===")

# --- Symmetric encryption: ONE key locks AND unlocks ------------------------
#"Symmetric" = the same secret key is used to encrypt and to decrypt.
key = Fernet.generate_key()        # a fresh random key - KEEP THIS SECRET
f = Fernet(key)                    # the "cipher" we use to lock/unlock

secret = "Attack at dawn!"
print(f"Plain text  : {secret}")

#ENCRYPT: text -> bytes -> scrambled "token". Unreadable without the key.
#encode changes to bytes
token = f.encrypt(secret.encode())
print(f"Encrypted   : {token.decode()}")

#DECRYPT: reverse it back to the original using the SAME key.
recovered = f.decrypt(token).decode()
print(f"Decrypted   : {recovered}")
print(f"Round-trip matches original? {recovered == secret}")

# --- What happens WITHOUT the right key -------------------------------------
print("\nTry to decrypt with a DIFFERENT key:")
wrong_cipher = Fernet(Fernet.generate_key())   # a different random key
try:
    wrong_cipher.decrypt(token)
except Exception as e:
    #It refuses - this is the security working as intended
    print(f"  Failed (as expected): {type(e).__name__} - wrong key can't unlock it")


# ===========================================================================
# PART 3 - ASYMMETRIC ENCRYPTION  (a public key + a private key)
# ===========================================================================
# Symmetric needs both sides to share ONE secret key - tricky to do safely.
# Asymmetric uses a PAIR:
#   public key  -> anyone can use it to ENCRYPT a message TO you
#   private key -> only YOU have it, and only it can DECRYPT
# This is what HTTPS, SSH keys, and signing are built on.
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import hashes

print("\n\n=== PART 3: ASYMMETRIC ENCRYPTION (public/private keys) ===")

#Generate a key PAIR. The private key contains the public one inside it.
private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
public_key = private_key.public_key()

note = "Meet me at 5pm"
print(f"Plain text : {note}")

#ENCRYPT using the PUBLIC key - anyone could do this part.
ciphertext = public_key.encrypt(
    note.encode(),
    padding.OAEP(                                   # OAEP = recommended safe padding
        mgf=padding.MGF1(algorithm=hashes.SHA256()),
        algorithm=hashes.SHA256(),
        label=None,
    ),
)
print(f"Encrypted  : {ciphertext.hex()[:48]}...  ({len(ciphertext)} bytes)")

#DECRYPT using the PRIVATE key - ONLY the key's owner can do this.
decrypted = private_key.decrypt(
    ciphertext,
    padding.OAEP(
        mgf=padding.MGF1(algorithm=hashes.SHA256()),
        algorithm=hashes.SHA256(),
        label=None,
    ),
).decode()
print(f"Decrypted  : {decrypted}")
print(f"Round-trip matches original? {decrypted == note}")

print("\nDone. Recap:")
print("  Encoding   = format change, NO key  (Base64 - NOT security!)")
print("  Hashing    = one-way fingerprint     (passwords, integrity checks)")
print("  Symmetric  = one shared key          (fast, for files/messages)")
print("  Asymmetric = public + private keys   (HTTPS, SSH, signing)")
