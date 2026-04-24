---
Task ID: 2
Agent: main
Task: Fix XML not being generated/displayed in billing module

Work Log:
- Investigated the billing module: API, frontend components, and XML generation
- Found the root cause: the `/api/invoices/[id]/xml` endpoint returned raw XML with `Content-Type: application/xml`, but the frontend (`invoice-detail.tsx` and `billing-view.tsx`) called `res.json()` which fails when the response is XML, not JSON
- This caused the XML to never be displayed or downloadable from the UI
- The actual XML generation (via `generateInvoiceXML()` in POST /api/invoices) was working correctly - the XML was being stored in the database
- Fixed the XML endpoint to return JSON by default (`{ xml, invoiceNumber }`) and raw XML only when Accept header includes `application/xml`
- Improved error handling in `invoice-detail.tsx`: fetchXml now shows specific error messages, resets state on invoice change
- Improved error handling in `billing-view.tsx`: handleDownloadXml now shows specific error messages
- Tested the complete flow: created order → confirmed → generated invoice with XML → verified XML endpoint returns JSON correctly
- All lint checks pass

Stage Summary:
- Root cause: XML endpoint returned raw XML but frontend expected JSON
- Fix: Changed XML endpoint to return JSON by default with `{ xml, invoiceNumber }` format
- Also improved error handling and state management in both invoice detail and billing view components
- Complete billing flow verified working: order creation → confirmation → invoice generation → XML retrieval
