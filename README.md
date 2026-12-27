# Na pot

A quiz and race game about Slovenia. One big screen, up to 12 phones, no app and no account.

**Play: https://guuswitjes.github.io/na-pot/**

1. Open the link on a laptop or TV and choose summer or winter.
2. Everyone scans the QR code with their phone and picks Dutch, English or Slovenian.
3. Travel past 14 stops: 10 questions and 4 races against each other.

On the big screen the space bar pauses and the right arrow skips.

## How it works

Plain HTML, CSS and JavaScript, without a build step. The public PeerJS server introduces the phones to the laptop; after that they talk to each other directly. Strict company or guest Wi-Fi can block this. Scores stay in the browser of the big screen.

Questions and texts are in `content.js`.

## Credits

[PeerJS](https://peerjs.com) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT), font Fredoka (OFL), map outline from Natural Earth (public domain). Built with Claude Code.
