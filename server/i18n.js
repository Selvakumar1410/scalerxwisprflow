/**
 * Localized spoken and UI responses for VoiceBook across English, Tamil, Hindi, and Kannada.
 */

const MESSAGES = {
  'ta-IN': {
    creditAdded: ({ customerName, amount, balance }) =>
      `${customerName} கணக்கில் ₹${amount} கடன் சேர்க்கப்பட்டது. புதிய நிலுவை ₹${balance}.`,
    paymentRecorded: ({ customerName, amount, balance }) =>
      `${customerName} இடமிருந்து ₹${amount} வசூல் செய்யப்பட்டது. மீதி நிலுவை ₹${balance}.`,
    disambiguate: ({ names }) =>
      `இரண்டு பெயர்கள் பொருந்துகின்றன: ${names}. யார் என்பதைத் தேர்வு செய்யுங்கள்.`,
    needsAmount: ({ targetName, isPayment }) =>
      isPayment
        ? `${targetName} எவ்வளவு ரூபாய் கொடுத்தார்?`
        : `${targetName} கணக்கில் எவ்வளவு ரூபாய் கடன் சேர்க்க வேண்டும்?`,
    needsEditAmount: () => 'கடைசி பதிவுக்கு புதிய தொகை எவ்வளவு?',
    needsCustomer: () => 'வாடிக்கையாளர் பெயர் மற்றும் தொகையைச் சொல்லுங்கள்.',
    lowConfidence: () =>
      'கடையில் சத்தம் அதிகமாக உள்ளது. மைக் அருகில் பெயரையும் தொகையும் தெளிவாகச் சொல்லுங்கள்.',
    undone: ({ customerName, amount }) =>
      `${customerName} கடைசி ₹${amount} பதிவு ரத்து செய்யப்பட்டது.`,
    nothingToUndo: () => 'ரத்து செய்ய சமீபத்திய பதிவு எதுவும் இல்லை.',
    edited: ({ customerName, amount, balance }) =>
      `${customerName} பதிவு ₹${amount} ஆக மாற்றப்பட்டது. புதிய நிலுவை ₹${balance}.`,
    nothingToEdit: () => 'மாற்ற சமீபத்திய பதிவு எதுவும் இல்லை.',
    summary: ({ todayCredit, todayCash, totalPendingUdhaar, topText }) =>
      `இன்றைய கடன் ₹${todayCredit}, வசூல் ₹${todayCash}, மொத்த நிலுவை ₹${totalPendingUdhaar}. ${topText}`,
    topBalancesPrefix: (items) =>
      items.length
        ? `அதிக நிலுவை: ${items.map((d) => `${d.name} ₹${d.balance}`).join(', ')}.`
        : 'நிலுவை எதுவும் இல்லை.',
    remindersReady: ({ count, threshold, names }) =>
      count > 0
        ? `₹${threshold} மேல் நிலுவை உள்ள ${count} பேருக்கு வாட்ஸ்அப் நினைவூட்டல் தயார்: ${names}.`
        : `₹${threshold} மேல் நிலுவை உள்ள வாடிக்கையாளர்கள் யாரும் இல்லை.`,
    resetDone: () => 'டெமோ கணக்குகள் மீட்டமைக்கப்பட்டன.',
    greeting: () =>
      'வணக்கம்! வாடிக்கையாளர் பெயர் மற்றும் தொகையைச் சொல்லுங்கள். உதாரணம்: ரமேஷ் சர்மா 150 ரூபாய் கடன்.',
  },
  'hi-IN': {
    creditAdded: ({ customerName, amount, balance }) =>
      `${customerName} के खाते में ₹${amount} उधार जोड़े गए। नया बैलेंस ₹${balance} है।`,
    paymentRecorded: ({ customerName, amount, balance }) =>
      `${customerName} से ₹${amount} नकद जमा हुए। बचा हुआ बैलेंस ₹${balance} है।`,
    disambiguate: ({ names }) =>
      `दो नाम मिले: ${names}। इनमें से कौन सा ग्राहक है?`,
    needsAmount: ({ targetName, isPayment }) =>
      isPayment
        ? `${targetName} ने कितने रुपये दिए?`
        : `${targetName} के खाते में कितने रुपये उधार लिखूं?`,
    needsEditAmount: () => 'पिछली एंट्री की नई रकम कितनी रखनी है?',
    needsCustomer: () => 'ग्राहक का नाम और रुपये बोलें।',
    lowConfidence: () =>
      'दुकान में शोर ज़्यादा है। कृपया माइक के पास नाम और रकम फिर से बोलें।',
    undone: ({ customerName, amount }) =>
      `${customerName} की ₹${amount} की पिछली एंट्री हटा दी गई।`,
    nothingToUndo: () => 'हटाने के लिए कोई हाल की एंट्री नहीं है।',
    edited: ({ customerName, amount, balance }) =>
      `${customerName} की एंट्री ₹${amount} कर दी गई। नया बैलेंस ₹${balance} है।`,
    nothingToEdit: () => 'बदलने के लिए कोई हाल की एंट्री नहीं है।',
    summary: ({ todayCredit, todayCash, totalPendingUdhaar, topText }) =>
      `आज का उधार ₹${todayCredit}, नकद वसूली ₹${todayCash}, और कुल बकाया ₹${totalPendingUdhaar} है। ${topText}`,
    topBalancesPrefix: (items) =>
      items.length
        ? `सबसे ज़्यादा बकाया: ${items.map((d) => `${d.name} ₹${d.balance}`).join(', ')}।`
        : 'कोई बकाया नहीं है।',
    remindersReady: ({ count, threshold, names }) =>
      count > 0
        ? `₹${threshold} से ज़्यादा बकाया वाले ${count} ग्राहकों के लिए WhatsApp रिमाइंडर तैयार हैं: ${names}।`
        : `₹${threshold} से ज़्यादा बकाया वाला कोई ग्राहक नहीं है।`,
    resetDone: () => 'डेमो खाता रीसेट कर दिया गया।',
    greeting: () =>
      'नमस्ते! ग्राहक का नाम और रकम बोलें। उदाहरण: रमेश शर्मा को 150 रुपये उधार लिख दो।',
  },
  'kn-IN': {
    creditAdded: ({ customerName, amount, balance }) =>
      `${customerName} ಖಾತೆಗೆ ₹${amount} ಸಾಲ ಸೇರಿಸಲಾಗಿದೆ. ಹೊಸ ಬಾಕಿ ₹${balance}.`,
    paymentRecorded: ({ customerName, amount, balance }) =>
      `${customerName} ಅವರಿಂದ ₹${amount} ನಗದು ಸ್ವೀಕರಿಸಲಾಗಿದೆ. ಉಳಿದ ಬಾಕಿ ₹${balance}.`,
    disambiguate: ({ names }) =>
      `ಎರಡು ಹೆಸರುಗಳು ಕಂಡುಬಂದಿವೆ: ${names}. ಯಾರನ್ನು ಆಯ್ಕೆ ಮಾಡಬೇಕು?`,
    needsAmount: ({ targetName, isPayment }) =>
      isPayment
        ? `${targetName} ಎಷ್ಟು ರೂಪಾಯಿ ಕೊಟ್ಟರು?`
        : `${targetName} ಖಾತೆಗೆ ಎಷ್ಟು ರೂಪಾಯಿ ಸೇರಿಸಬೇಕು?`,
    needsEditAmount: () => 'ಕೊನೆಯ ನಮೂದಿಗೆ ಹೊಸ ಮೊತ್ತ ಎಷ್ಟು?',
    needsCustomer: () => 'ಗ್ರಾಹಕರ ಹೆಸರು ಮತ್ತು ರೂಪಾಯಿಗಳನ್ನು ಹೇಳಿ.',
    lowConfidence: () =>
      'ಅಂಗಡಿಯಲ್ಲಿ ಶಬ್ದ ಹೆಚ್ಚಾಗಿದೆ. ದಯವಿಟ್ಟು ಮೈಕ್ ಹತ್ತಿರ ಹೆಸರು ಮತ್ತು ಮೊತ್ತವನ್ನು ಮತ್ತೆ ಹೇಳಿ.',
    undone: ({ customerName, amount }) =>
      `${customerName} ಅವರ ₹${amount} ಕೊನೆಯ ನಮೂದನ್ನು ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ.`,
    nothingToUndo: () => 'ರದ್ದುಗೊಳಿಸಲು ಯಾವುದೇ ಇತ್ತೀಚಿನ ನಮೂದು ಇಲ್ಲ.',
    edited: ({ customerName, amount, balance }) =>
      `${customerName} ನಮೂದನ್ನು ₹${amount} ಗೆ ನವೀಕರಿಸಲಾಗಿದೆ. ಹೊಸ ಬಾಕಿ ₹${balance}.`,
    nothingToEdit: () => 'ಬದಲಾಯಿಸಲು ಯಾವುದೇ ಇತ್ತೀಚಿನ ನಮೂದು ಇಲ್ಲ.',
    summary: ({ todayCredit, todayCash, totalPendingUdhaar, topText }) =>
      `ಇಂದಿನ ಸಾಲ ₹${todayCredit}, ಸಂಗ್ರಹವಾದ ನಗದು ₹${todayCash}, ಒಟ್ಟು ಬಾಕಿ ₹${totalPendingUdhaar}. ${topText}`,
    topBalancesPrefix: (items) =>
      items.length
        ? `ಪ್ರಮುಖ ಬಾಕಿಗಳು: ${items.map((d) => `${d.name} ₹${d.balance}`).join(', ')}.`
        : 'ಯಾವುದೇ ಬಾಕಿ ಇಲ್ಲ.',
    remindersReady: ({ count, threshold, names }) =>
      count > 0
        ? `₹${threshold} ಕ್ಕಿಂತ ಹೆಚ್ಚು ಬಾಕಿ ಇರುವ ${count} ಗ್ರಾಹಕರಿಗೆ WhatsApp ಜ್ಞಾಪನೆ ಸಿದ್ಧವಾಗಿದೆ: ${names}.`
        : `₹${threshold} ಕ್ಕಿಂತ ಹೆಚ್ಚು ಬಾಕಿ ಇರುವ ಗ್ರಾಹಕರು ಯಾರೂ ಇಲ್ಲ.`,
    resetDone: () => 'ಡೆಮೋ ಡೇಟಾ ಮರುಹೊಂದಿಸಲಾಗಿದೆ.',
    greeting: () =>
      'ನಮಸ್ಕಾರ! ಗ್ರಾಹಕರ ಹೆಸರು ಮತ್ತು ಮೊತ್ತವನ್ನು ಹೇಳಿ. ಉದಾಹರಣೆ: ರಮೇಶ್ ಶರ್ಮಾ 150 ರೂಪಾಯಿ ಸಾಲ.',
  },
  'en-IN': {
    creditAdded: ({ customerName, amount, balance }) =>
      `Added ₹${amount} credit to ${customerName}. New balance is ₹${balance}.`,
    paymentRecorded: ({ customerName, amount, balance }) =>
      `Recorded ₹${amount} payment from ${customerName}. Remaining balance is ₹${balance}.`,
    disambiguate: ({ names }) =>
      `Two matches found: ${names}. Which customer did you mean?`,
    needsAmount: ({ targetName, isPayment }) =>
      isPayment
        ? `How many rupees did ${targetName} pay?`
        : `How many rupees should I add for ${targetName}?`,
    needsEditAmount: () => 'What new amount in rupees should I set for the last entry?',
    needsCustomer: () => 'Please tell the customer name and amount in rupees.',
    lowConfidence: () =>
      'Background noise is high or audio was unclear. Please repeat the customer name and amount closer to the mic.',
    undone: ({ customerName, amount }) =>
      `Cancelled ${customerName}'s ₹${amount} entry.`,
    nothingToUndo: () => 'No recent transaction to undo.',
    edited: ({ customerName, amount, balance }) =>
      `Updated ${customerName}'s entry to ₹${amount}. New balance is ₹${balance}.`,
    nothingToEdit: () => 'No recent transaction found to update.',
    summary: ({ todayCredit, todayCash, totalPendingUdhaar, topText }) =>
      `Today's credit is ₹${todayCredit}, cash collected is ₹${todayCash}, and total pending balance is ₹${totalPendingUdhaar}. ${topText}`,
    topBalancesPrefix: (items) =>
      items.length
        ? `Top balances: ${items.map((d) => `${d.name} ₹${d.balance}`).join(', ')}.`
        : 'No pending balances.',
    remindersReady: ({ count, threshold, names }) =>
      count > 0
        ? `Prepared WhatsApp reminders for ${count} customers owing ₹${threshold} or more: ${names}.`
        : `No customers owe ₹${threshold} or more right now.`,
    resetDone: () => 'Demo shop ledger reset to starter data.',
    greeting: () =>
      'Hello! Tell me the customer name and amount in rupees, for example: Ramesh Sharma 150 rupees credit.',
  },
};

export function normalizeLang(lang) {
  return Object.prototype.hasOwnProperty.call(MESSAGES, lang) ? lang : 'en-IN';
}

export function getMsg(lang, key, params = {}) {
  const safeLang = normalizeLang(lang);
  const fn = MESSAGES[safeLang][key] || MESSAGES['en-IN'][key];
  return fn(params);
}
