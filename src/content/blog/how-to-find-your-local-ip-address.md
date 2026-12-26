---
title: 'How to Find Your Local IP Address on Any Device'
description: 'Step-by-step guides to find your local IP address on Windows, macOS, Linux, Android, and iOS. Understand private vs public IPs and why both matter.'
publishedAt: 2026-12-26
author: 'Brandon Visca'
heroImage: 'https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=1200&h=600&fit=crop'
tags: ['ip address', 'networking', 'privacy', 'ip-lookup']
draft: false
---

Every device connected to your router carries two IP addresses at once. One faces the internet, and the other exists only inside your home network. The second one is your **local IP address**, and knowing how to find it matters more than most people realize. You need it to set up a printer, forward a port, run a local server, or troubleshoot why one laptop cannot reach another on the same Wi-Fi.

This article walks you through finding your local IP on every major operating system. It also explains the difference between public and private addresses, how **NAT** hides your local network from the outside world, and why a website might still glimpse your internal address despite that shield.

## What a Local IP Address Actually Is

A local IP address is a number your router assigns to each device on your network. It is not reachable from the open internet. Instead, it only works inside your house, office, or coffee shop LAN. The most common ranges you will see are:

- 192.168.x.x
- 10.x.x.x
- 172.16.x.x to 172.31.x.x

These blocks are reserved by RFC 1918 specifically for private networks. No packet with one of these addresses as a destination will be routed across the public internet. That is by design. It lets millions of homes reuse the same 192.168.1.7 without conflict, because each network is its own isolated island.

Your **public IP address** is the one the rest of the internet sees. It belongs to your router (or modem), not to your laptop. For a deeper breakdown of how the two relate, read our guide on [public IP vs private IP address](/blog/public-ip-vs-private-ip-address).

## Why Your Device Has Two IP Addresses

Think of your router as a receptionist. The outside world dials the main company number (your public IP). The receptionist then forwards the call to the correct desk inside the building (your local IP). This translation is called **Network Address Translation (NAT)**, and it is the reason a single public IP can serve an entire household of phones, laptops, and smart TVs.

NAT is not encryption. It is a routing convenience. It hides the layout of your internal network, but it does not make the devices themselves invisible. If you are curious about the mechanics, we cover [what NAT is and how it works](/blog/what-is-nat-and-how-it-works) in detail.

## How to Find Your Local IP Address on Windows

There are three reliable ways on Windows 10 and 11. Choose whichever feels fastest.

### Using the Settings App

1. Press the Windows key and click the gear icon to open **Settings**.
2. Navigate to **Network \& Internet**.
3. Select **Wi-Fi** or **Ethernet**, depending on your connection.
4. Click the active network name.
5. Scroll to **IPv4 address**. The number shown is your local IP.

### Using the Command Prompt

1. Press Windows key + R, type `cmd`, and press Enter.
2. Type `ipconfig` and press Enter.
3. Look for the adapter you are using (Wi-Fi or Ethernet).
4. Find the line that reads **IPv4 Address**.

### Using PowerShell

1. Open PowerShell from the Start menu.
2. Type `Get-NetIPAddress -AddressFamily IPv4 | Select-Object IPAddress`.
3. The output lists your local IPs. Ignore 127.0.0.1; the rest belong to your network adapters.

## How to Find Your Local IP Address on macOS

Apple makes the process straightforward, though the path varies slightly by macOS version.

### Through System Settings (macOS Ventura and later)

1. Open **System Settings** from the Apple menu.
2. Click **Network** in the sidebar.
3. Select your active connection (Wi-Fi or Ethernet).
4. Click **Details**.
5. The **IP address** field under the TCP/IP tab is your local IP.

### Through System Preferences (older macOS versions)

1. Open **System Preferences**.
2. Click **Network**.
3. Select the active interface on the left.
4. Your local IP appears in the status area on the right.

### Using the Terminal

1. Open Terminal from Applications > Utilities.
2. Type `ipconfig getifaddr en0` for Wi-Fi, or `ipconfig getifaddr en1` for Ethernet.
3. Press Enter. The returned number is your local IP.

If you are unsure whether you are on Wi-Fi or Ethernet, run `ifconfig` and look for the interface with a status of **active** and an **inet** entry that starts with 192.168, 10., or 172.

## How to Find Your Local IP Address on Linux

Most distributions expose the local IP through the GUI or the terminal.

### Using the GUI

1. Open **Settings**.
2. Go to **Network** or **Wi-Fi**.
3. Click the gear icon next to your active connection.
4. The **IPv4 Address** or **Address** field shows your local IP.

### Using the Terminal

1. Open a terminal window.
2. Type `ip addr show` or the shorter `ip a`.
3. Look for the interface you are using. Wi-Fi is often `wlan0` or `wlp2s0`; Ethernet is often `eth0` or `enp3s0`.
4. Find the line starting with `inet`. The number before the slash is your local IP.

Alternatively, `hostname -I` prints every IP assigned to the machine, including IPv6 addresses. The IPv4 local address is usually the first block of four numbers separated by dots.

## How to Find Your Local IP Address on Android

Android hides the local IP deeper than desktop operating systems, but it is still accessible.

### Standard Android (Pixel, Samsung, etc.)

1. Open **Settings**.
2. Tap **Network \& Internet** (or **Connections** on Samsung).
3. Tap **Wi-Fi**.
4. Tap the gear icon next to your current network.
5. Scroll down to find **IP address**.

On some Samsung phones, the path is **Settings > Connections > Wi-Fi > tap the network name > IP address**.

### Using a Third-Party Network App

If your manufacturer has buried the field, any network utility app from F-Droid or the Play Store that reads interface information will display your local IP instantly. Just search for "network analyzer" and pick one with recent updates and no excessive permission requests.

## How to Find Your Local IP Address on iOS

iOS does not surface the local IP in the main Settings menu, but it is only a couple of taps away.

1. Open **Settings**.
2. Tap **Wi-Fi**.
3. Tap the blue **i** icon next to your connected network.
4. Your **IP Address** is listed under the DHCP section.

If your network uses a static configuration instead of DHCP, the same screen shows the manually assigned address.

## How Local IP Leaks Happen

Your router keeps your local IPs hidden from the public internet under normal circumstances. Yet some protocols bypass that protection. **WebRTC**, which browsers use for video calls and peer-to-peer file transfers, can request your local IP to establish a direct connection. A malicious or poorly coded website can extract that address with a few lines of JavaScript, even though it has no legitimate need for it.

The leak does not expose your exact street address, but it does reveal the internal topology of your network. Combined with your public IP, it gives trackers more data to fingerprint you. We explain the full mechanism in our article on [whether websites can see your local IP address](/blog/can-websites-see-your-local-ip-address).

To close the hole, disable WebRTC in your browser or use an extension that blocks local IP requests. Most VPN apps also patch this by default.

## When You Need to Know Your Local IP

Finding your local IP is not an everyday task, but several scenarios demand it.

**Port forwarding.** If you want to host a game server, access a security camera from outside your home, or run a personal NAS, your router needs to know which local device should receive incoming traffic. That rule is impossible to write without the target device's local IP.

**Local network troubleshooting.** When a printer, smart speaker, or file share stops responding, the first diagnostic step is to confirm both devices are on the same subnet. That means comparing their local IPs.

**Static DHCP assignments.** Some routers let you reserve a specific local IP for a device based on its MAC address. This keeps the address stable across reboots, which is useful for servers and IoT hubs.

**VPN split tunneling.** A split tunnel routes some traffic through the VPN and some through your normal connection. Configuring it often requires knowing the local IP range the VPN adapter uses.

If you ever need to change your IP address entirely, for example to bypass a temporary block or reset a misbehaving lease, our guide on [how to change your IP address](/blog/how-to-change-your-ip-address) covers every reliable method.

## What to Do Now

If you followed the steps above, you now have your local IP written down. Test whether it is static or dynamic by rebooting your router and checking again. If the number changes, your router is using DHCP with a short lease time. For devices that need a fixed address, log into your router's admin panel and set a static lease for that MAC address.

To see the public address your router shows to the rest of the world, visit our [IP lookup tool](/ip-lookup). The two numbers together give you a complete picture of how your device sits on the network.
