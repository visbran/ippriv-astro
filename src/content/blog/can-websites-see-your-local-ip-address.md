---
title: 'Can Websites See Your Local IP Address?'
description: 'Most websites only see your public IP, but some techniques can expose your local address. Learn how NAT protects you, when WebRTC leaks happen, and how to stay private.'
publishedAt: 2026-12-12
author: 'Brandon Visca'
heroImage: 'https://images.unsplash.com/photo-1661577804141-6f0180f82373?w=1200&h=600&fit=crop'
tags: ['privacy', 'ip-address', 'security', 'networking', 'webrtc']
draft: false
---

Most people assume that a website sees exactly what they see on their screen: the public IP address assigned by their Internet Service Provider. In most cases, that assumption is correct. When you visit a site, the server at the other end records the source address of the TCP connection, which is the public IP assigned to your router. Your laptop, phone, and smart TV all sit behind that router on a separate local network with their own local IP addresses. Under normal circumstances, a website cannot see those internal addresses.

There is, however, a well-documented exception. A technology called **WebRTC** can accidentally expose your local IP address to websites that ask for it. Understanding when this happens, why it exists, and how to stop it is a practical part of managing your digital footprint.

## What a Local IP Address Actually Is

Every device on your home network receives an IP address from your router. These addresses belong to ranges reserved for private use, defined in **RFC 1918**. The most common ranges are:

- 10.0.0.0 to 10.255.255.255
- 172.16.0.0 to 172.31.255.255
- 192.168.0.0 to 192.168.255.255

Your router assigns one of these addresses to each device using **DHCP**. The address might look like `192.168.1.24` or `10.0.0.5`. It is not unique on the internet. Millions of households have a device at `192.168.1.1` or `192.168.0.1`. These addresses only have meaning inside your own network.

When you open a browser and load a page, your device sends a request through the router. The router replaces your local IP with its own public IP before forwarding the packet. This process is called **Network Address Translation**, and we explain the full mechanics in our article on [how NAT works](/blog/what-is-nat-and-how-it-works). The web server sees the public IP, responds to it, and your router passes the reply back to the correct device.

Because of this design, a standard HTTP request carries no information about your local IP. The server only sees the public address. You can confirm which public address websites see by using our [IP lookup tool](/ip-lookup).

## How NAT Protects Your Local Network

NAT is not a security tool in the formal sense. It was invented to conserve IPv4 addresses. But it has a privacy side effect. Because local IPs are not routable on the public internet, an attacker or a website cannot send a packet directly to `192.168.1.10` and expect it to reach your laptop. The public routing infrastructure simply does not know where that address lives.

This separation means that even if a website somehow learned your local IP address, it could not use that information to initiate a direct connection to your device from the outside. The address is only meaningful inside your network. That said, knowing a local IP address can still be useful to trackers. It adds another data point to a **browser fingerprint**, helping distinguish your device from others that share the same public IP. If you are behind a corporate network or a university system, the local IP range might even reveal which department or building you are in.

## The WebRTC Exception

**WebRTC**, which stands for Web Real-Time Communication, is a browser technology that enables video calls, voice chat, and peer-to-peer file transfers directly between browsers without plugins. It is built into Chrome, Firefox, Safari, and Edge. To set up a direct connection between two peers, WebRTC needs to know the network paths available to each browser. That includes both the public IP and the local IP.

The browser gathers this information through a process called **ICE (Interactive Connectivity Establishment)**. It asks the operating system for a list of network interfaces and their associated IP addresses. It then makes this list available to JavaScript running on the page through the `RTCPeerConnection` API. Any website can request this information. Most do not, because they have no reason to. But advertising networks, analytics providers, and fingerprinting scripts often do.

When a script calls `RTCPeerConnection.createOffer()`, the browser generates a Session Description Protocol (SDP) blob that contains both the public and local IP addresses. If the website has a simple STUN server configured, it can receive both addresses without the user ever noticing.

This behavior is not a bug. It is how WebRTC is designed to work. The specification assumes that both peers need to find the best path to each other, and local IPs are essential for that. The problem is that most users are not initiating video calls when they browse news sites. The technology is being repurposed for tracking.

## How Common Is Local IP Leakage?

Studies from browser fingerprinting research projects, including the **AmIUnique** and **Cover Your Tracks** initiatives by the Electronic Frontier Foundation, have shown that local IP exposure through WebRTC is widespread. Any browser with WebRTC enabled and JavaScript active can leak local addresses to any site that requests them. The leak does not require a user action like clicking a button or granting a permission. The script runs silently in the background.

Firefox used to expose both IPv4 and IPv6 local addresses. Chromium-based browsers typically expose the local IPv4 address. The exact behavior shifts with browser versions, but the core issue remains. As of late 2026, WebRTC local IP exposure is still a default behavior in every major desktop browser.

## How to Test Whether Your Local IP Is Exposed

The most reliable way to check is to use a dedicated **WebRTC leak test**. These tests create a temporary `RTCPeerConnection` and report back every IP address the browser reveals. You should look for addresses in the RFC 1918 ranges listed earlier. If you see an address like `192.168.x.x` or `10.x.x.x`, your local IP is leaking.

You can also run a quick manual check. Open your browser's developer console, paste a small JavaScript snippet that creates an `RTCPeerConnection`, and inspect the SDP offer. If it contains your local IP, the leak is active. Be careful when running untrusted scripts from the internet. Use a reputable testing site or inspect the code first.

We cover broader IP leak scenarios, including DNS and IPv6 leaks, in our guide on [how to prevent IP leaks](/blog/how-to-prevent-ip-leaks). If you are using a VPN, a WebRTC leak can expose your real local network even when your public IP is masked.

## How to Stop Local IP Leaks

There are several ways to block or limit WebRTC local IP exposure. The right method depends on your browser and how much functionality you are willing to trade.

**Firefox users** have the most control. Type `about:config` in the address bar and search for `media.peerconnection.enabled`. Setting this to `false` disables WebRTC entirely. This stops all leaks but also breaks any site that relies on WebRTC for video calls or peer-to-peer transfers. If you want a middle ground, set `media.peerconnection.ice.default_address_only` to `true`. This tells Firefox to only share your public IP address with WebRTC peers, not your local addresses. Another option is to install the **uBlock Origin** extension and enable its filter list that blocks WebRTC local IP exposure.

**Chromium-based browsers** (Chrome, Edge, Brave, Opera) do not expose the same granular preferences. You can disable WebRTC entirely through command-line flags, but this is impractical for daily browsing. The most practical approach is to use an extension that intercepts WebRTC requests and strips local IPs from the SDP. Extensions like **WebRTC Control** or **WebRTC Leak Prevent** are designed for this. Be selective about extensions. Only install ones with open-source code and a clear privacy policy. Extensions that intercept network data have broad access to your traffic.

**Safari** handles WebRTC differently. Apple has implemented stricter privacy controls, and Safari does not expose local IP addresses to web pages in the same way as Chromium and Firefox. The browser uses a technique called **mDNS** (multicast DNS) to mask local IPs with randomized hostnames. This makes Safari more resistant to local IP leakage by default, though not entirely immune in all configurations.

**VPN users** should note that a VPN masks your public IP but does not automatically block WebRTC local IP leaks. Your local IP is still your local IP, even if your public traffic is tunneled through a VPN server. Some VPN providers include a WebRTC leak protection feature in their browser extensions. Check your VPN's settings or use a leak test while the VPN is active.

## What Websites Actually Do With This Information

A local IP address on its own is not a smoking gun. It cannot reveal your name, your exact location, or your browsing history. But it is a powerful fingerprinting signal. When combined with other data points, such as your user-agent string, screen resolution, installed fonts, and timezone, it makes your browser more unique.

Advertising networks use this uniqueness to track you across sites without cookies. If your browser fingerprint is rare enough, you can be identified even if you clear cookies, use private browsing mode, or block third-party trackers. Your local IP adds entropy to that fingerprint. Two users behind the same public IP at an office might be distinguishable because one is on `192.168.1.15` and the other is on `192.168.1.32`.

In some cases, the local IP range itself reveals information about the network you are on. A `10.0.x.x` address might suggest a corporate environment. A `172.16.x.x` range could indicate a university or hotel network. This is not precise geolocation, but it helps profiling systems categorize you.

## Mobile Devices and Local IPs

On smartphones and tablets, the same principles apply, but the risk profile is slightly different. iOS Safari uses the mDNS approach mentioned earlier, which limits exposure. Android browsers vary by manufacturer and version. Chrome on Android does expose local IPs through WebRTC, though the practical impact is lower because mobile networks often use **Carrier-Grade NAT**, which means your public IP is already shared with hundreds of other users.

Mobile apps are a separate issue. Apps that use WebRTC for video calls have access to local network information at the operating system level. This is outside the scope of browser leakage but worth keeping in mind if you use web-based services inside an app wrapper.

## What to Do Now

If you are concerned about local IP exposure, run a WebRTC leak test today. If your local IP appears, pick one of the fixes above based on your browser. Firefox users can adjust `about:config` settings. Chromium users should consider a reputable extension. Safari users are mostly covered by default but should still test after major OS updates.

Remember that WebRTC is only one of several ways your real IP address can leak. DNS leaks, IPv6 leaks, and time-zone mismatches can all undermine a VPN or proxy setup. We cover the full landscape in our article on [WebRTC IP leaks explained](/blog/webrtc-ip-leak-explained). For a broader understanding of what your public IP reveals, read our guide on [what an IP address reveals](/blog/what-does-an-ip-address-reveal).

Your local IP address is not a secret password, but it is information you did not choose to share. Controlling who gets it is a small but concrete step toward a cleaner digital footprint.
