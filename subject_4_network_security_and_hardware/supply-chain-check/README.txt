Spot the tampered package (Cyber Subject 4, Module 6)
=====================================================

This folder has the three files used in the video:

  update_clean.py     the real "check for updates" tool
  update_tampered.py  the same tool with one hidden malicious line added
  update_info.json    the version numbers both tools read

Follow along in a terminal, inside this folder:

  1. Run both tools. The output looks exactly the same.
       python3 update_clean.py
       python3 update_tampered.py
     (On Windows, type python instead of python3.)

  2. Check the fingerprint (checksum) of each file. The two hashes are different.
       Mac:           shasum -a 256 update_clean.py
                      shasum -a 256 update_tampered.py
       Linux:         sha256sum update_clean.py update_tampered.py
       Windows:       certutil -hashfile update_clean.py SHA256
                      certutil -hashfile update_tampered.py SHA256

  3. Find the suspicious line.
       Mac / Linux:   grep -n -E "urllib|http" update_tampered.py
       Windows:       findstr /n /r "urllib http" update_tampered.py

  4. Print the whole file to read it.
       Mac / Linux:   cat update_tampered.py
       Windows:       type update_tampered.py

This is a safe training example. The "phone home" address does not exist,
and the user ID is made up, so nothing real is ever sent.
