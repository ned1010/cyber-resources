import hmac
import sys
import time

# TRAINING EXAMPLE: the safe version.
# hmac.compare_digest always checks the whole string, so right and wrong
# guesses take the same time. There is nothing for an attacker to measure.

SECRET = "sunflower"


def check_password(guess):
    return hmac.compare_digest(guess.encode(), SECRET.encode())


guess = sys.argv[1] if len(sys.argv) > 1 else input("Password: ")
start = time.perf_counter()
ok = check_password(guess)
ms = (time.perf_counter() - start) * 1000
print(("Access granted" if ok else "Access denied") + f" ({ms:.1f} ms)")
