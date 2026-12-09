/*
  ANIMEVERSE AUTHORIZED VIDEO PROVIDERS

  IMPORTANT:
  - This file accepts only embed/playback URLs supplied by a provider you are
    licensed or otherwise authorized to use.
  - Mux and Cloudflare Stream are video-hosting services. They do NOT grant
    anime distribution rights or supply anime episodes.
  - Never put API secrets, signing keys, or private tokens in this browser file.
    Those must stay on a secure backend/server.

  MUX example (for a video you own/have rights to):
  window.ANIME_PROVIDERS["ANILIST_ANIME_ID"] = {
    1: "https://player.mux.com/YOUR_PUBLIC_PLAYBACK_ID"
  };

  CLOUDFLARE STREAM example (for a video you own/have rights to):
  window.ANIME_PROVIDERS["ANILIST_ANIME_ID"] = {
    1: "https://customer-YOUR_CODE.cloudflarestream.com/YOUR_VIDEO_UID/iframe"
  };

  VIMEO OTT / other licensed provider:
  Use only the exact embed URL returned by that provider's official dashboard/API,
  and only if the contract permits embedding on your website.
*/
window.ANIME_PROVIDERS = window.ANIME_PROVIDERS || {};
