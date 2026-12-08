from scapy.all import sniff

# This function defines what to do with each caught packet
def process_packet(packet):
    print(packet.summary()) # Prints a quick, readable summary of the packet

print("Listening for 5 packets...")
# Sniff 5 packets and send each one to our process_packet function
sniff(count=5, prn=process_packet)
