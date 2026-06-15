# 🧪 Automated E2E Test: TS003 Kelasku Info Edit

This repository contains an automated UI test built with **TypeScript** and **Playwright**. It is designed to validate the **Edit/Update** functionality of an informational post within the "Kelasku" (My Class) module.

Engineered for high reliability, this script incorporates advanced Quality Engineering (QE) practices, including dynamic iframe targeting, multi-layered locator fallbacks, DOM state debugging, PDF report generation, and automated email notification.

---

## ✨ Architectural Highlights & QE Features

* **Timestamped Test Data:** Automatically generates unique payloads (e.g., `Test Edit 20260615151419`) to ensure that every test run validates a fresh DOM update, eliminating false positives from previous executions.
* **Deep Iframe Traversal:** Employs a strategic loop to locate and interact with the Rich Text Area, seamlessly handling nested `html` and `body` elements across different `iframe` selector variations.
* **Smart UI Fallbacks (Self-Healing):** If the Edit/Pencil icon is not found on the primary dashboard, the script automatically navigates into the specific Class Detail view and attempts to locate the edit controls from within the workspace.
* **DOM State Dumping:** If elements are missing, the script dumps active buttons, iframes, and input fields to the console. This acts as a localized telemetry system, drastically reducing debugging time when UI structures change.
* **Comprehensive Reporting:** Compiles test execution logs and captures a final visual state screenshot, packaging them into a professional PDF report.

---

## 📋 Prerequisites

To run this test locally or in a CI/CD pipeline, ensure you have the following installed:

* **Node.js** (v16.x or higher recommended)
* **npm** or **yarn** (Package managers)

### Setup & Installation

1. Install the core dependencies defined in your `package.json`:
```bash
npm install

```


2. Install Playwright's required browser binaries:
```bash
npx playwright install chromium

```



---

## ⚙️ Configuration (.env)

The test suite relies on environment variables for flexible execution across different environments (Local, Staging, Production). Create a `.env` file in your root directory and configure the following parameters:

| Environment Variable | Description | Default Value |
| --- | --- | --- |
| `HEADLESS` | Boolean flag to run the browser without a GUI. | `true` |
| `TIMEOUT_MS` | Maximum allowable time (in milliseconds) for an element to resolve. | `30000` |
| `WAIT_AFTER_ACTION_SECONDS` | Seconds to wait before taking the concluding screenshot. | `3` |
| `KELASKU_EDIT_INFO_TEXT` | Custom text to inject. If omitted, defaults to a timestamped string. | `Test Edit {Timestamp}` |
| `SEND_EMAIL` | Set to `true` to dispatch the finalized PDF report via email. | `false` |

*(Note: Dependencies such as authentication credentials and Mailjet API keys are managed by the shared `automation_shared.js` module).*

---

## 🚀 Execution Guide

Run the script using your preferred TypeScript execution engine (e.g., `ts-node` or `tsx`):

```bash
npx tsx <filename>.ts

```

### 🔄 Test Execution Lifecycle

1. **Authentication & Setup:** Initializes an isolated Chromium context and executes the login sequence.
2. **Navigation:** Waits for the loading spinner to unmount from the DOM, then navigates to the "Kelasku" module.
3. **Element Targeting & Fallback:** * Iterates through an array of 10 different CSS/SVG/Role-based locators to find the Edit button.
* *Fallback:* If all locators fail, it opens the class details, optionally clicks "Masuk" (Enter), and retries the edit locators.


4. **Rich Text Modification:** Identifies the correct iframe and injects the dynamically generated text payload.
5. **Submission:** Submits the form via the "Ubah Info" (Update Info) button.
6. **Teardown & Verification:** Captures visual evidence (`screenshot3_kelasku_info_edit.png`), gracefully terminates the browser context, and generates the PDF report.

---

## 📂 Output Artifacts

Following completion, whether the test **PASSED** or **FAILED**, the following artifacts are generated:

* **Screenshot:** `screenshot3_kelasku_info_edit.png`
* **Execution Report:** `test_report_kelasku_info_edit.pdf`

---

## 🛠️ Maintenance

* **Locator Arrays:** The array of locators in `openEditInfoForm` (`editSelectors`) is currently very broad (10 selectors). While excellent for stability, it is recommended to periodically review the `DEBUG` console outputs. Remove legacy selectors that are no longer present in the application to optimize execution speed.
* **Component Abstraction:** If the "Rich Text Area" iframe structure is used in other modules (e.g., Create, Reply), consider moving the `fillRichTextArea` function into `automation_shared.js` to adhere strictly to DRY (Don't Repeat Yourself) principles.
