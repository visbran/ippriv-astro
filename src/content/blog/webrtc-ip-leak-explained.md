---
title: 'WebRTC IP Leak: What It Is and How to Protect Your Real IP Address'
description: 'Learn what a WebRTC IP leak is, why your browser can expose your real IP address even when using a VPN, and how to detect and prevent WebRTC leaks.'
publishedAt: 2026-05-16
author: 'Brandon Visca'
heroImage: 'https://images.unsplash.com/photo-1563986768494-4dee2763ff3f?w=1200&h=600&fit=crop'
tags: ['WebRTC', 'IP leak', 'VPN', 'privacy', 'browser security']
draft: false
---

## What Is a WebRTC IP Leak?

WebRTC (Web Real-Time Communication) is a browser technology that enables direct peer-to-peer communication (video calls, voice chat, file sharing) without requiring plugins or external software. It is built into every modern browser: Chrome, Firefox, Safari, Edge, and Opera.

The problem? WebRTC uses Interactive Connectivity Establishment (ICE) to discover the best path between peers. Part of this process involves gathering **candidate IP addresses** (including your local (private) IP and your **public IP address**) and sharing them with the remote peer. Even if you are connected through a VPN that hides your real IP from websites, WebRTC can bypass the VPN tunnel entirely and expose your actual IP address to the websites you visit.

This is called a **WebRTC IP leak**.

## Why WebRTC Leaks Are a Serious Privacy Threat

Most users rely on VPNs to mask their IP address and maintain anonymity online. A WebRTC leak defeats this protection silently: there is no pop-up, no warning, and no indication in the browser that the leak is occurring. The user appears anonymous to the websites they visit, but their real IP is exposed in the WebRTC handshake.

The implications are significant:

- **VPN users lose anonymity** without knowing it
- **Journalists and activists** under surveillance may be de-anonymized
- **Torrent users** relying on VPN for privacy can have their real IP exposed
- **Bug bounty hunters** testing from behind a VPN may expose their home IP

The vulnerability has been documented since 2015, yet it remains present in browsers by default unless explicitly disabled.

## How Does a WebRTC IP Leak Happen?

Here is the technical sequence:

1. Your browser connects to a VPN. Your external IP is now the VPN server's IP.
2. You visit a website. The website cannot see your real IP: only the VPN's IP.
3. The website includes JavaScript that initiates a WebRTC connection (STUN request).
4. The browser sends a STUN (Session Traversal Utilities for NAT) request to a STUN server to determine the public IP.
5. The response from the STUN server contains your **real public IP address**, which the JavaScript reads and can transmit to the website.

The JavaScript does not need any special permissions. It runs inside a normal web page, and modern browsers allow it by default.

### Example STUN Request Flow

```
Browser → STUN Server (stun:stun.example.com) → Browser
Response contains: {mappedAddress: "203.0.113.42", ...}
```

The `mappedAddress` field in the STUN response is the real public IP. With a few lines of JavaScript, any website can extract it:

```javascript
function getPublicIP() {
  const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com' }] });
  pc.createDataChannel('');
  pc.createOffer().then(offer => pc.setLocalDescription(offer));
  pc.onicecandidate = function(event) {
    if (!event.candidate) return;
    const ip = /([0-9]{1,3}(\.[0-9]{1,3}){3})/.exec(event.candidate.address);
    if (ip) console.log('Real IP:', ip[1]);
  };
}
```

This code pattern is actively used.

## How to Test for a WebRTC IP Leak

The fastest way to check is to use our [WebRTC Leak Test](/webrtc-leak-test) tool. It lists the IP addresses your browser reveals through WebRTC and compares them with the address our site sees. Run it once without your VPN, connect the VPN, restart your browser, then run it again.

Manual test steps:

1. Disconnect from your VPN.
2. Visit a site like `whatismyip.com` and note your IP.
3. Connect to your VPN and restart your browser, so that it does not reuse a connection opened before the VPN.
4. Visit `whatismyip.com` again: it should show the VPN IP.
5. Open the browser console (F12) and run the WebRTC detection code above.
6. If the console shows your real IP from step 2 while the VPN is on, you have a WebRTC leak.

## How to Prevent WebRTC IP Leaks

### For Browser Users

**Firefox:**
1. Type `about:config` in the address bar.
2. Search for `media.peerconnection.enabled`.
3. Set it to `false`. This disables WebRTC entirely.

**Chrome and Edge (Desktop):**
Neither browser has a simple WebRTC switch in its settings, but these options help:

1. Install an extension that changes the WebRTC policy, such as Google's [WebRTC Network Limiter](https://chromewebstore.google.com/detail/webrtc-network-limiter/npeicpdbkakmehahjeeohfdhnlpdklia). Open its options and choose the one that sends WebRTC through your proxy server. It was last updated in 2023, so test again to confirm that it works.
2. Alternatively, use **Firefox**, where you can turn WebRTC off completely.

uBlock Origin is not a fix for this leak. Its WebRTC option only hid local addresses, never your public IP, and it was [removed from desktop browsers in version 1.38](https://github.com/gorhill/uBlock/wiki/Prevent-WebRTC-from-leaking-local-IP-address).

**Brave:**
1. Open Settings and search for "WebRTC".
2. Set the WebRTC IP handling policy to "Disable non-proxied UDP".

The default depends on Brave's fingerprinting protection, so check the setting instead of assuming you are covered.

**Safari, and Chrome on phones:**
We found no documented setting that turns WebRTC off for normal browsing. Apple does not describe Safari's "Hide IP address" option as a WebRTC setting. Use a VPN app that covers the whole device, then test again.

### For Website and App Developers

If you are building a real-time application:

- Use **TURN servers** that relay all traffic through a TURN server, ensuring no direct peer IP is exposed.
- Configure your STUN/TURN servers carefully: avoid exposing raw internal addresses.
- Consider disabling WebRTC entirely if peer-to-peer communication is not required.
- Implement WebRTC leak checks in your security testing pipeline.

## Does Disabling WebRTC Break Anything?

For most users: no. WebRTC is primarily used for video calling apps (Google Meet, Discord, Facebook Messenger), browser-based file transfers, and live streaming. If you do not use any of these features, you can safely disable it.

If you rely on real-time communication, use a VPN with built-in WebRTC leak protection, and test it before you rely on it. You can also keep a second browser for calls.

## Quick Checklist: WebRTC Leak Protection

- [ ] Test your current browser for WebRTC leaks
- [ ] Disable WebRTC in Firefox via `about:config`
- [ ] In Chrome or Edge, use an extension that changes the WebRTC policy
- [ ] In Brave, set the policy to "Disable non-proxied UDP"
- [ ] Verify your VPN has a built-in WebRTC leak blocker
- [ ] Test again after making changes

## Test Your Setup

Run the [WebRTC leak test](/webrtc-leak-test) now to see if your current setup is exposing your real IP address.
