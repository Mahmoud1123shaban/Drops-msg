// Spotify track ID extraction & embed HTML
window.DropSpotify = (() => {
  function extractSpotifyId(input) {
    if (!input) return '';
    const trimmed = input.trim();
    const urlMatch = trimmed.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/([a-zA-Z0-9]+)/i);
    if (urlMatch) return urlMatch[1];
    const uriMatch = trimmed.match(/spotify:track:([a-zA-Z0-9]+)/i);
    if (uriMatch) return uriMatch[1];
    if (/^[a-zA-Z0-9]{22}$/.test(trimmed)) return trimmed;
    return '';
  }

  function spotifyIframeHTML(trackId) {
    return `<iframe style="border-radius:12px" src="https://open.spotify.com/embed/track/${encodeURIComponent(trackId)}?utm_source=generator&theme=0" width="100%" height="152" frameBorder="0" allowfullscreen="" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;
  }

  return { extractSpotifyId, spotifyIframeHTML };
})();
