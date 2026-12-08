import sys
import time

# TRAINING EXAMPLE: a password check that leaks time.
# It compares one letter at a time and stops at the first wrong letter,
# so a guess with more correct letters takes longer to be rejected.
# The delay per letter is made much bigger than real life so you can see it.

SECRET = "sunflower"


def check_password(guess):
    if len(guess) != len(SECRET):
        return False
    for g, s in zip(guess, SECRET):
        if g != s:
            return False
        time.sleep(0.05)  # exaggerated so the leak is easy to see
    return True


guess = sys.argv[1] if len(sys.argv) > 1 else input("Password: ")
start = time.perf_counter()
ok = check_password(guess)
ms = (time.perf_counter() - start) * 1000
print(("Access granted" if ok else "Access denied") + f" ({ms:.1f} ms)")
