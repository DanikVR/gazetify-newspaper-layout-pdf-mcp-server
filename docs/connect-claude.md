# MCP server for newspaper layout and PDF: connect Claude to Gazetify

[Gazetify](https://gazetify.nsju.org.ua/en/) has a hosted MCP server (connector) for Claude: Claude sees your issues and templates and edits them, using your own Claude subscription. No API key is needed.

1. Sign in to Gazetify and open **AI settings → Connecting Claude**.
2. Press **Connect to Claude**. In Claude click **Continue**, then **Connect**. The Gazetify page opens: click **Allow**.
3. Start a **new chat** in Claude and write: “Show my newspapers in Gazetify”.

Every editor has a personal connector address. Do not publish it.

| Ask Claude | What happens |
|---|---|
| “Make the next issue and lay out page 1 from this story” | A new issue from your template; the page changes in the open editor |
| “Proofread the issue” | Corrections with reasons, each can be undone |
| “Add an arrowword on page 16, January words” | The grid, the clues and a QR code with the answers |
| “Is the issue ready for print?” | Empty frames, cut text and wide gaps are listed by page |
| “Make the Ukrainian version” | A translated copy with the same layout |

Deleting an issue, publishing it and giving access are better left with a question: set these commands to “Always ask” in the connector’s permissions.

The [Chrome extension](../chrome-extension) puts Claude to the right of the editor in one window: open `chrome://extensions`, turn on Developer mode, press **Load unpacked** and choose the folder. It reads nothing from the page and sends nothing.

[Open Gazetify →](https://gazetify.nsju.org.ua/en/)
