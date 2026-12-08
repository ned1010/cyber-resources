Timing attack (Cyber Subject 4, Module 6)
=========================================

This folder has the two files used in the video:

  vulnerable.py      a password check that stops at the first wrong letter
  constant_time.py   the safe version, using hmac.compare_digest

The secret password in both files is: sunflower

Follow along in a terminal, inside this folder:

  1. Try the vulnerable check with a guess that is wrong from the first letter,
     then with a guess that is one letter off. Compare the times.
       python3 vulnerable.py aaaaaaaaa
       python3 vulnerable.py sunflowes

  2. Try the same two guesses, plus the real password, on the safe version.
     The time stays at about 0.0 ms every time.
       python3 constant_time.py aaaaaaaaa
       python3 constant_time.py sunflowes
       python3 constant_time.py sunflower

  (On Windows, type python instead of python3.)

The delay in vulnerable.py is made much bigger than real life so you can see it.
Real timing attacks measure differences of microseconds over thousands of tries.
