import requests, socket

#requests
r = requests.get("https://httpbin.org/get", timeout=5)
# print(dir(r)) #prints all the methods
print(f"  Status      : {r.status_code}")
print(f"  Content-Type: {r.headers.get('content-type')}")
print(f"  Your IP     : {r.json().get('origin')}")
print()

#Post method
r_post = requests.post("https://httpbin.org/post", data={'username': 'admin', 'password': 'test'})
print(r_post.status_code)
#Using Socket package
#socket - establish connection between two computers 
#requests ip address and port number
# Hostname -> IP
host = "scanme.nmap.org" 
ip= socket.gethostbyname(host)
print(f"{host} -> {ip}")
# IP -> hostname (reverse DNS)
try:
    rev = socket.gethostbyaddr(ip)
    print(f"Reverse DNS: {rev[0]}")
except socket.herror:
    print("No reverse DNS record")


#Scan your own port
def scan_port(host, port, timeout=2.0):

    #AF_INET - which langauge is the address written (IPv4 or IPv6) (AF_INET-IPv4) and (AF_INET6 - IPv6) 
    #SOCK_STREAM - TCP or UDP (two different protocols) - SOCK_STREAM (TCP) or SOCK_DGRAM (UDP) 
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(timeout)
        return s.connect_ex((host, port)) == 0

# target = '127.0.0.1'   # localhost = this machine
target = 'scanme.nmap.org'
print(f'Scanning {target} (your own computer)')
common = [22, 80, 443, 3306, 5432, 6379, 8080, 27017]
for port in common:
    state = 'OPEN' if scan_port(target, port) else 'closed'
    print(f'  port {port:>5}: {state}')



#scapy - package for packet mainpulation
#Lets us BUILD a packet field-by-field, SEND it, and READ the reply.
#Layers are stacked with the "/" operator:  IP()/TCP()/"data"
#NOTE: sending/sniffing raw packets needs root -> run with: sudo .venv/bin/python networking.py
from scapy.all import *
# from scapy.all import IP, ICMP, sr1
#IP - IP
#ICMP - Internet Control Message Protocol

#Craft a single packet: IP layer (where to) + ICMP layer (a ping)
#dst = the address we are sending to
packet = IP(dst="scanme.nmap.org")/ICMP()
packet.show()  #uncomment to print every field of the packet we built

#sr1 = "send and receive 1 reply" - sends the packet, waits for ONE answer
#timeout=2 -> give up after 2 seconds, verbose=0 -> don't print scapy's own logs
reply = sr1(packet, timeout=2, verbose=0)

#If reply is None the host didn't answer (down, or blocking pings)
if reply:
    print(f"Ping reply from {reply.src} (host is up)")
else:
    print("No ping reply (host down or blocking ICMP)")


#TCP SYN scan with scapy - the manual version of what scan_port() did above.
#flags="S" sends a SYN (the first step of the TCP handshake).
#An open port replies SYN-ACK (flags 0x12); a closed port replies RST (0x14).
def syn_scan(host, port, timeout=2):
    #Build: IP layer -> TCP layer set to our target port with the SYN flag
    pkt = IP(dst=host)/TCP(dport=port, flags="S")
    resp = sr1(pkt, timeout=timeout, verbose=0)
    #No answer at all -> treat as filtered/closed
    if resp is None:
        return "closed/filtered"
    #Did we get a TCP layer back, and was it a SYN-ACK?
    if resp.haslayer(TCP) and resp.getlayer(TCP).flags == 0x12:
        return "OPEN"
    return "closed"

print(f"\nScapy SYN scan of {target}")
for port in common:
    print(f"  port {port:>5}: {syn_scan(target, port)}")


#sniff = capture live packets off the wire (like tcpdump/Wireshark, but scriptable)
# count=5 -> grab 5 packets then stop.  summary() -> one short line per packet.
captured = sniff(count=5)        #uncomment to try (needs root)
captured.summary()
