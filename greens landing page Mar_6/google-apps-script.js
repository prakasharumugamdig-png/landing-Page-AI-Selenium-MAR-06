/**
 * GREENS TECHNOLOGIES — GOOGLE APPS SCRIPT
 * ==========================================
 * This script receives lead form submissions from the landing page
 * and saves them to a Google Sheet automatically.
 *
 * SETUP INSTRUCTIONS:
 * 1. Go to https://sheets.google.com and create a new spreadsheet
 * 2. Name the first sheet "Leads"
 * 3. Add headers in Row 1: Name | Phone | Email | Experience | Timestamp | Source | Page URL
 * 4. Open Extensions > Apps Script
 * 5. Paste this entire file and save (Ctrl+S)
 * 6. Click "Deploy" > "New Deployment"
 * 7. Type: "Web app", Execute as: "Me", Who has access: "Anyone"
 * 8. Click "Deploy" and copy the Web App URL
 * 9. Paste that URL into script.js as SHEET_WEBHOOK_URL
 */

const SHEET_NAME = 'Leads';

function doPost(e) {
    try {
        const data = JSON.parse(e.postData.contents);
        const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);

        // Auto-add headers if sheet is empty
        if (sheet.getLastRow() === 0) {
            sheet.appendRow(['Name', 'Phone', 'Email', 'Experience', 'Timestamp', 'Source', 'Page URL']);
            sheet.getRange(1, 1, 1, 7).setFontWeight('bold').setBackground('#2d5a50').setFontColor('#ffffff');
        }

        // Append lead row
        sheet.appendRow([
            data.name || '',
            data.phone || '',
            data.email || '',
            data.experience || '',
            data.timestamp || new Date().toISOString(),
            data.source || 'Landing Page',
            data.page_url || ''
        ]);

        // Optional: Send email notification
        sendEmailNotification(data);

        return ContentService
            .createTextOutput(JSON.stringify({ status: 'success' }))
            .setMimeType(ContentService.MimeType.JSON);

    } catch (err) {
        return ContentService
            .createTextOutput(JSON.stringify({ status: 'error', message: err.toString() }))
            .setMimeType(ContentService.MimeType.JSON);
    }
}

function sendEmailNotification(data) {
    try {
        const TO_EMAIL = 'your-email@gmail.com'; // <-- Change this to your email
        const subject = '🎯 New Lead: AI Selenium Course — ' + data.name;
        const body = `
New lead submitted on the AI Selenium Automation landing page!

Name:        ${data.name}
Phone:       ${data.phone}
Email:       ${data.email}
Experience:  ${data.experience}
Submitted:   ${new Date(data.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}

View all leads: ${SpreadsheetApp.getActiveSpreadsheet().getUrl()}
    `;
        MailApp.sendEmail(TO_EMAIL, subject, body);
    } catch (err) {
        console.warn('Email send failed:', err);
    }
}

// Handle CORS preflight
function doGet(e) {
    return ContentService
        .createTextOutput('Greens Technologies Lead Capture — OK')
        .setMimeType(ContentService.MimeType.TEXT);
}
