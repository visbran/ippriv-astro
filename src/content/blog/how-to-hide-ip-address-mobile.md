---
title: "How to Hide Your IP Address on Android and iPhone"
description: "Hide your IP address on your phone, step by step: VPN and always-on settings on Android, Private Relay and Safari on iPhone, free options, and how to check it."
publishedAt: 2026-06-06
updatedAt: 2026-12-31
author: "Brandon Visca"
heroImage: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=1200&h=600&fit=crop"
tags: ["privacy", "mobile", "Android", "iOS", "IP address"]
---

To hide your IP address on a phone, use a VPN app. It is the simplest option that covers your browser and your other apps, on both Android and iPhone. Websites then see the address of the VPN server instead of yours.

You cannot turn off, remove or delete your IP address. Your phone needs one to receive anything from the internet. You can only show a different one.

| Method | Works on | What it covers | Cost |
|---|---|---|---|
| VPN app | Android, iPhone | Browser and most apps | Usually paid |
| Tor Browser | Android | That browser only | Free |
| Onion Browser | iPhone | That browser only | Free |
| Safari, "Trackers Only" | iPhone | Known trackers in Safari | Free |
| iCloud Private Relay | iPhone | Safari browsing | Included with iCloud+ |
| Incognito mode | Android, iPhone | Nothing: it does not hide your IP | Free |

## How to Hide Your IP Address on Android

Android has no built-in switch that hides your IP address. You need a VPN app or a browser that uses Tor.

### Use a VPN app

1. Check your current address with our [IP lookup tool](/ip-lookup) and write it down.
2. Install a VPN app from Google Play or from the provider's own website.
3. Open it, choose a server and connect. Android asks for permission the first time.
4. Look for the key icon or the VPN notification, then check your address again.

Not sure which service to trust? Read [how to choose a VPN for IP privacy](/blog/how-to-choose-a-vpn-for-ip-privacy) first.

### Stop your real IP from showing when the VPN drops

A VPN connection can stop when your phone changes network. Android has two settings for this, [available since Android 7.0](https://support.google.com/work/android/answer/9213914?hl=en):

1. Open **Settings > Network & internet > VPN**. On Samsung phones, look under **Connections > More connection settings > VPN**.
2. Tap the gear icon next to your VPN.
3. Turn on **Always-on VPN**.
4. Turn on **Block connections without VPN**.

Menu names change between brands and versions, and some VPN apps do not offer these options. If yours has its own kill switch, turn that on. Here is [how a kill switch works](/blog/what-is-a-vpn-kill-switch).

These settings are not perfect. In 2022, the VPN provider Mullvad reported that Android still sends [connectivity checks outside the VPN](https://mullvad.net/en/blog/2022/10/10/android-leaks-connectivity-check-traffic/) when it joins a Wi-Fi network, even with the block turned on.

### Hide your IP in one browser only

[Tor Browser for Android](https://www.torproject.org/download/#android) sends its traffic through several relays run by volunteers. It is free, but slower, and some sites block it. Your other apps keep using your normal address.

### Can Android limit IP address tracking?

Not in the way an iPhone can. "Limit IP Address Tracking" is an Apple setting, and we found no equivalent in Android's own settings.

Chrome was going to offer something close, called IP Protection, for Incognito mode. Google has since [discontinued it and removed it from Chrome](https://privacysandbox.google.com/protections/ip-protection). Guides that still tell you to turn it on are out of date.

## How to Hide Your IP Address on iPhone

### Use a VPN app

1. Check your current address with our [IP lookup tool](/ip-lookup) and write it down.
2. Install a VPN app from the App Store.
3. Open it and allow it to add a VPN configuration when iOS asks.
4. Connect, then check your address again.

### Hide your IP from trackers in Safari, for free

This works without a subscription. Open **Settings > Apps > Safari > Hide IP Address** and choose **Trackers Only**. Apple then sends traffic to [known trackers through its relays](https://www.apple.com/legal/privacy/data/en/safari/).

The websites you open still see your real address. Only the trackers on those pages do not.

### Turn on iCloud Private Relay

[Private Relay](https://support.apple.com/en-us/102602) is part of iCloud+, the paid iCloud plans. It hides your address from the websites you open in Safari.

1. Open **Settings**, tap your name, then **iCloud**.
2. Tap **Private Relay** and turn it on.

It does not replace a VPN. It is made for Safari, not for your other apps, and it is not available in every country. We compare the two in [what is Apple Private Relay](/blog/what-is-apple-private-relay).

### What "Limit IP Address Tracking" does

This switch turns Private Relay on or off for one network. If Private Relay does not seem to work, check it in both places:

- **Wi-Fi:** Settings > Wi-Fi, then the info button next to the network.
- **Cellular:** Settings > Cellular, then your number. On iOS 18 or earlier, tap **Cellular Data Options**.

Apple explains both in [its support article](https://support.apple.com/en-us/102022).

### Use Tor on an iPhone

There is no Tor Browser for iPhone. The Tor Project [recommends Onion Browser](https://support.torproject.org/tormobile/tormobile-3/) instead. Apple's rules for browsers mean it cannot offer the same protection as Tor Browser on other devices.

## How to Hide Your IP Address for Free

These options cost nothing:

- **On Android:** Tor Browser, for that browser only.
- **On iPhone:** Safari's "Trackers Only" setting, or Onion Browser.
- **On both:** the free plan of a VPN service that also sells a paid one. Expect slower speeds, data limits or fewer locations.

Be careful with VPN apps that are only free. Running servers costs money, and some of these apps earn it by collecting or selling data about their users. That defeats the purpose. We explain it in [the hidden cost of free VPNs](/blog/hidden-cost-of-free-vpn-services).

## What Does Not Really Hide Your IP

- **Incognito mode.** It keeps your history off your phone. Websites [still see the same address](/blog/does-incognito-mode-hide-your-ip-address).
- **Switching between Wi-Fi and mobile data.** You get a different address, but it still belongs to your internet provider or your carrier. The same goes for public Wi-Fi.
- **Airplane mode.** Turning it on and off may give you a new mobile address. The new one still points to your carrier.
- **Your carrier's shared address.** Many carriers put many customers behind one public address. A website may not be able to tell you apart by address alone, but your carrier can.
- **A Wi-Fi proxy.** Android and iPhone let you set a proxy for a Wi-Fi network, but it does not apply to mobile data, and apps can ignore it. A proxy also does not encrypt your traffic by itself. See [Tor, VPN and proxy compared](/blog/tor-vs-vpn-vs-proxy).

## Check That It Worked

1. With your VPN off, open our [IP lookup tool](/ip-lookup) and write down the address and the provider name.
2. Turn the VPN on, then close your browser completely and open it again. A browser can keep using a connection it opened before the VPN.
3. Look up your address again. Both the address and the provider should be different.
4. Run the [WebRTC leak test](/webrtc-leak-test). It shows whether your browser reveals another address.
5. If you see your real provider, especially with an IPv6 address, your VPN may [not cover IPv6](/blog/ipv6-leaks-why-your-real-ip-escapes-vpn).

Do the test on Wi-Fi and again on mobile data. The result can be different.

## What Hiding Your IP Does Not Do

Apps and websites have other ways to know you:

- **Your account.** If you are signed in, the service knows who you are.
- **Your location permission.** An app allowed to use GPS gets your real position. Remove the permission or allow only an approximate location.
- **Cookies and device details.** They can link your visits even when your address changes.

Your VPN provider can also see the address you connect from. You are moving your trust from your carrier to that company, so choose it with care. Read more on [whether you can be tracked with a VPN](/blog/can-you-be-tracked-with-a-vpn).

## Frequently Asked Questions

### Can I turn off my IP address on my phone?

No. Without an IP address, your phone could not load a page or receive a message over the internet. You can only hide it behind another one, with a VPN for example.

### Can I hide my IP address in Chrome on my phone?

Not with a Chrome setting. Incognito mode does not do it, and Google removed its IP Protection feature. Use a VPN app, which also covers Chrome.

### Does my phone have the same IP address as my computer?

Usually, yes, when both use the same Wi-Fi: websites often see one shared IPv4 address for the whole home. With IPv6, each device normally has its own. On mobile data, your phone uses an address from your carrier. See [mobile and desktop IP addresses compared](/blog/mobile-vs-desktop-ip-addresses).

### How do I block an IP address on my phone?

That is a different task: it means stopping someone else's address from reaching you. Phones have no simple setting for it. If someone bothers you, block their number or account in the app they use. To block an address for your whole home, use your router's settings.

### Does a VPN hide my IP address from my carrier?

No. Your carrier gives your phone its address, so it always knows it. With a VPN, it can see that you are connected to a VPN server, but not which websites you open through it.
