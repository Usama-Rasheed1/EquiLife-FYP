# Components

The colours, type and rules are in [DESIGN.md](../../../DESIGN.md).

| Where | What |
|---|---|
| `ui/` | Building blocks for every screen: buttons, fields, dialogs, loading, empty and error states |
| `public/` | Frame, content and FAQ of the pages for visitors |
| `Layout.jsx` | Frame of the signed-in pages: menu, notifications, settings |
| `Protected.jsx` | Lets only signed-in people with the right role in, and loads their profile |
| `*Dialog.jsx`, `*Modal.jsx` | One window each, such as logging food or taking a check-in |

To add a page: write it in `src/pages`, add its route in `src/App.jsx`, load its data with `useLoad` and show it with `Loaded`.
