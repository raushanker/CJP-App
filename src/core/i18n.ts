import { useLanguageStore } from '../store/useLanguageStore';

type Translations = {
  [key: string]: {
    en: string;
    hi: string;
  };
};

const translations: Translations = {
  'Account': { en: 'Account', hi: 'खाता' },
  'App Settings': { en: 'App Settings', hi: 'ऐप सेटिंग्स' },
  'Support': { en: 'Support', hi: 'सहायता' },
  'Account Actions': { en: 'Account Actions', hi: 'खाता कार्रवाइयां' },
  'Edit Profile': { en: 'Edit Profile', hi: 'प्रोफ़ाइल संपादित करें' },
  'Membership Card': { en: 'Membership Card', hi: 'सदस्यता कार्ड' },
  'Membership Status': { en: 'Membership Status', hi: 'सदस्यता स्थिति' },
  'Push Notifications': { en: 'Push Notifications', hi: 'पुश सूचनाएं' },
  'App Theme': { en: 'App Theme', hi: 'ऐप थीम' },
  'Language': { en: 'Language', hi: 'भाषा' },
  'Contact Support': { en: 'Contact Support', hi: 'सहायता संपर्क' },
  'Privacy Policy': { en: 'Privacy Policy', hi: 'गोपनीयता नीति' },
  'Terms of Service': { en: 'Terms of Service', hi: 'सेवा की शर्तें' },
  'Rate the App': { en: 'Rate the App', hi: 'ऐप को रेट करें' },
  'Logout': { en: 'Logout', hi: 'लॉग आउट' },
  'Log Out': { en: 'Log Out', hi: 'लॉग आउट' },
  'Login': { en: 'Login', hi: 'लॉग इन करें' },
  'Log In': { en: 'Log In', hi: 'लॉग इन करें' },
  'Save Changes': { en: 'Save Changes', hi: 'परिवर्तन सहेजें' },
  'Complete Profile': { en: 'Complete Profile', hi: 'प्रोफ़ाइल पूरी करें' },
  'Cancel': { en: 'Cancel', hi: 'रद्द करें' },
  'Ok': { en: 'Ok', hi: 'ठीक है' },
  'Yes': { en: 'Yes', hi: 'हाँ' },
  'No': { en: 'No', hi: 'नहीं' },
  'Skip': { en: 'Skip', hi: 'छोड़ें' },
  'Submit': { en: 'Submit', hi: 'जमा करें' },
  'Create': { en: 'Create', hi: 'बनाएं' },
  'Join': { en: 'Join', hi: 'शामिल हों' },
  'Joined': { en: 'Joined', hi: 'शामिल हुए' },
  'Share': { en: 'Share', hi: 'साझा करें' },
  'Sign': { en: 'Sign', hi: 'हस्ताक्षर करें' },
  'Signed': { en: 'Signed', hi: 'हस्ताक्षरित' },
  'Save': { en: 'Save', hi: 'सहेजें' },
  'Saved': { en: 'Saved', hi: 'सहेजा गया' },
  'Sign Up': { en: 'Sign Up', hi: 'साइन अप करें' },
  'Continue': { en: 'Continue', hi: 'जारी रखें' },
  'Back': { en: 'Back', hi: 'पीछे' },
  'Next': { en: 'Next', hi: 'आगे' },
  'Search': { en: 'Search', hi: 'खोजें' },
  'Filter': { en: 'Filter', hi: 'फ़िल्टर' },
  'Apply': { en: 'Apply', hi: 'लागू करें' },
  'Clear': { en: 'Clear', hi: 'साफ़ करें' },
  'Post': { en: 'Post', hi: 'पोस्ट करें' },
  'Comment': { en: 'Comment', hi: 'टिप्पणी करें' },
  'Like': { en: 'Like', hi: 'पसंद करें' },
  'Report': { en: 'Report', hi: 'रिपोर्ट करें' },
  'Delete': { en: 'Delete', hi: 'हटाएं' },
  'Edit': { en: 'Edit', hi: 'संपादित करें' },
  
  // Main Tabs & Headers
  'Home': { en: 'Home', hi: 'होम' },
  'Campaigns': { en: 'Campaigns', hi: 'अभियान' },
  'Events': { en: 'Events', hi: 'कार्यक्रम' },
  'Profile': { en: 'Profile', hi: 'प्रोफ़ाइल' },
  'For You': { en: 'For You', hi: 'आपके लिए' },
  'Following': { en: 'Following', hi: 'फॉलो कर रहे हैं' },
  
  // Drawer
  'Join CJP': { en: 'Join CJP', hi: 'CJP से जुड़ें' },
  'Volunteer': { en: 'Volunteer', hi: 'स्वयंसेवक' },
  'Protest': { en: 'Protest', hi: 'विरोध प्रदर्शन' },
  'Petitions': { en: 'Petitions', hi: 'याचिकाएं' },
  'About CJP': { en: 'About CJP', hi: 'CJP के बारे में' },
  
  // Profile Activity
  'Posts': { en: 'Posts', hi: 'पोस्ट' },
  'No activity yet.': { en: 'No activity yet.', hi: 'अभी तक कोई गतिविधि नहीं।' },
  
  // Filtering Tabs
  'All': { en: 'All', hi: 'सभी' },
  'Active': { en: 'Active', hi: 'सक्रिय' },
  'Completed': { en: 'Completed', hi: 'पूरा हुआ' },
  'Upcoming': { en: 'Upcoming', hi: 'आगामी' },
  'Past': { en: 'Past', hi: 'पिछला' },
  
  // Profile specific
  'Join the Party': { en: 'Join the Party', hi: 'पार्टी में शामिल हों' },
  'Log in to participate in campaigns, sign petitions, and connect with other members.': { en: 'Log in to participate in campaigns, sign petitions, and connect with other members.', hi: 'अभियानों में भाग लेने, याचिकाओं पर हस्ताक्षर करने और अन्य सदस्यों से जुड़ने के लिए लॉग इन करें।' },
  'Log In / Sign Up': { en: 'Log In / Sign Up', hi: 'लॉग इन / साइन अप करें' },
  '+ Add Headline/Bio': { en: '+ Add Headline/Bio', hi: '+ हेडलाइन/बायो जोड़ें' },
  'Follow': { en: 'Follow', hi: 'फॉलो करें' },
  'View All': { en: 'View All', hi: 'सभी देखें' },

  // Campaigns specific
  'No campaigns found': { en: 'No campaigns found', hi: 'कोई अभियान नहीं मिला' },
  'Check back later for new campaigns': { en: 'Check back later for new campaigns', hi: 'नए अभियानों के लिए बाद में देखें' },

  // Events specific
  'No Events': { en: 'No Events', hi: 'कोई कार्यक्रम नहीं' },
  'No events to show right now.': { en: 'No events to show right now.', hi: 'अभी दिखाने के लिए कोई कार्यक्रम नहीं है।' },

  // Main Tabs

  // Drawer Items

  // Create Post
  'Create Post': { en: 'Create Post', hi: 'पोस्ट बनाएं' },
  'Have your say': { en: 'Have your say', hi: 'अपनी बात कहें' },
  'Log in to post your thoughts, share images, or create polls for the CJP community.': { en: 'Log in to post your thoughts, share images, or create polls for the CJP community.', hi: 'CJP समुदाय के लिए अपने विचार पोस्ट करने, चित्र साझा करने या पोल बनाने के लिए लॉग इन करें।' },
  'Public': { en: 'Public', hi: 'सार्वजनिक' },
  "What's on your mind?": { en: "What's on your mind?", hi: "आपके मन में क्या है?" },
  'Write a caption (optional)...': { en: 'Write a caption (optional)...', hi: 'एक कैप्शन लिखें (वैकल्पिक)...' },
  'Write something about this YouTube video...': { en: 'Write something about this YouTube video...', hi: 'इस YouTube वीडियो के बारे में कुछ लिखें...' },
  'Text': { en: 'Text', hi: 'टेक्स्ट' },
  'Image': { en: 'Image', hi: 'चित्र' },
  'Video': { en: 'Video', hi: 'वीडियो' },
  'Poll': { en: 'Poll', hi: 'पोल' },
  'Add Photo': { en: 'Add Photo', hi: 'फोटो जोड़ें' },
  'Paste YouTube video URL here...': { en: 'Paste YouTube video URL here...', hi: 'यहां YouTube वीडियो URL पेस्ट करें...' },
  'Ask a question...': { en: 'Ask a question...', hi: 'एक प्रश्न पूछें...' },
  'Options': { en: 'Options', hi: 'विकल्प' },
  'Option': { en: 'Option', hi: 'विकल्प' },
  'Add Option': { en: 'Add Option', hi: 'विकल्प जोड़ें' },
  'Posting...': { en: 'Posting...', hi: 'पोस्ट कर रहा है...' },
  'Post Now': { en: 'Post Now', hi: 'अभी पोस्ट करें' },
  'Guidelines & Help': { en: 'Guidelines & Help', hi: 'दिशानिर्देश और सहायता' },
  'Post Guidelines': { en: 'Post Guidelines', hi: 'पोस्ट दिशानिर्देश' },
  'Text limit is 1000 characters.': { en: 'Text limit is 1000 characters.', hi: 'टेक्स्ट की सीमा 1000 अक्षर है।' },
  'You can attach up to 6 images. Use the crop tool to frame it nicely.': { en: 'You can attach up to 6 images. Use the crop tool to frame it nicely.', hi: 'आप 6 चित्र तक संलग्न कर सकते हैं। इसे अच्छे से फ्रेम करने के लिए क्रॉप टूल का उपयोग करें।' },
  'Video links must be from YouTube. Ensure they are valid watch URLs.': { en: 'Video links must be from YouTube. Ensure they are valid watch URLs.', hi: 'वीडियो लिंक YouTube से होने चाहिए। सुनिश्चित करें कि वे वैध वॉच URL हैं।' },
  'Polls can have up to 4 options.': { en: 'Polls can have up to 4 options.', hi: 'पोल में 4 विकल्प तक हो सकते हैं।' },
  'Community Standards & Reporting': { en: 'Community Standards & Reporting', hi: 'सामुदायिक मानक और रिपोर्टिंग' },
  'Respect others. If any post hurts sentiments, incites violence, or breaks rules, please use the "Report" button on the post. Users can report posts and comments. Authors can edit or delete their own posts and comments at any time.': { en: 'Respect others. If any post hurts sentiments, incites violence, or breaks rules, please use the "Report" button on the post. Users can report posts and comments. Authors can edit or delete their own posts and comments at any time.', hi: 'दूसरों का सम्मान करें। यदि कोई पोस्ट भावनाओं को आहत करती है, हिंसा भड़काती है, या नियम तोड़ती है, तो कृपया पोस्ट पर "रिपोर्ट" बटन का उपयोग करें। उपयोगकर्ता पोस्ट और टिप्पणियों की रिपोर्ट कर सकते हैं। लेखक किसी भी समय अपनी पोस्ट और टिप्पणियों को संपादित या हटा सकते हैं।' },

  // Create Event
  'Edit Event': { en: 'Edit Event', hi: 'कार्यक्रम संपादित करें' },
  'Create Event': { en: 'Create Event', hi: 'कार्यक्रम बनाएं' },
  '📅 Host an event for the community. Enter the date, time, and location accurately.': { en: '📅 Host an event for the community. Enter the date, time, and location accurately.', hi: '📅 समुदाय के लिए एक कार्यक्रम आयोजित करें। तिथि, समय और स्थान सही-सही दर्ज करें।' },
  'Add Banner Image': { en: 'Add Banner Image', hi: 'बैनर चित्र जोड़ें' },
  'Event Title *': { en: 'Event Title *', hi: 'कार्यक्रम का शीर्षक *' },
  'What is the event called?': { en: 'What is the event called?', hi: 'कार्यक्रम का नाम क्या है?' },
  'Description *': { en: 'Description *', hi: 'विवरण *' },
  'Details about the event...': { en: 'Details about the event...', hi: 'कार्यक्रम के बारे में विवरण...' },
  'Date *': { en: 'Date *', hi: 'दिनांक *' },
  'YYYY-MM-DD': { en: 'YYYY-MM-DD', hi: 'YYYY-MM-DD' },
  'Time *': { en: 'Time *', hi: 'समय *' },
  'e.g. 10:00 AM': { en: 'e.g. 10:00 AM', hi: 'उदा. 10:00 AM' },
  'Location *': { en: 'Location *', hi: 'स्थान *' },
  'Event address or virtual link': { en: 'Event address or virtual link', hi: 'कार्यक्रम का पता या वर्चुअल लिंक' },
  'Updating...': { en: 'Updating...', hi: 'अपडेट हो रहा है...' },
  'Creating...': { en: 'Creating...', hi: 'बना रहा है...' },
  'Update Event': { en: 'Update Event', hi: 'कार्यक्रम अपडेट करें' },
  'Event Guidelines': { en: 'Event Guidelines', hi: 'कार्यक्रम दिशानिर्देश' },
  'Creating an Event': { en: 'Creating an Event', hi: 'एक कार्यक्रम बनाना' },
  'Provide an accurate date, time, and location.': { en: 'Provide an accurate date, time, and location.', hi: 'एक सटीक तिथि, समय और स्थान प्रदान करें।' },
  'Describe the event clearly so members know what to expect.': { en: 'Describe the event clearly so members know what to expect.', hi: 'कार्यक्रम का स्पष्ट रूप से वर्णन करें ताकि सदस्यों को पता चले कि क्या उम्मीद करनी है।' },
  'Add a banner image to attract more participants.': { en: 'Add a banner image to attract more participants.', hi: 'अधिक प्रतिभागियों को आकर्षित करने के लिए एक बैनर चित्र जोड़ें।' },
  'You can edit or delete your event later if plans change.': { en: 'You can edit or delete your event later if plans change.', hi: 'यदि योजना बदलती है तो आप बाद में अपने कार्यक्रम को संपादित या हटा सकते हैं।' },
  'Community Standards': { en: 'Community Standards', hi: 'सामुदायिक मानक' },
  'Events must be appropriate and adhere to community standards. Promoting illegal activities or violence is strictly prohibited.': { en: 'Events must be appropriate and adhere to community standards. Promoting illegal activities or violence is strictly prohibited.', hi: 'कार्यक्रम उचित होने चाहिए और सामुदायिक मानकों का पालन करना चाहिए। अवैध गतिविधियों या हिंसा को बढ़ावा देना सख्त वर्जित है।' },

  // Membership Card
  'No member data found. Please log in.': { en: 'No member data found. Please log in.', hi: 'कोई सदस्य डेटा नहीं मिला। कृपया लॉग इन करें।' },
  "I'm a proud member of Cockroach Janta Party (CJP)!": { en: "I'm a proud member of Cockroach Janta Party (CJP)!", hi: "मुझे कॉकरोच जनता पार्टी (CJP) का सदस्य होने पर गर्व है!" },
  'MEMBER ID': { en: 'MEMBER ID', hi: 'सदस्य आईडी' },
  'Join the revolution at cockroachjantaparty.com': { en: 'Join the revolution at cockroachjantaparty.com', hi: 'cockroachjantaparty.com पर क्रांति में शामिल हों' },
  'Your official CJP digital membership card': { en: 'Your official CJP digital membership card', hi: 'आपका आधिकारिक CJP डिजिटल सदस्यता कार्ड' },
  'Cockroach Janta Party': { en: 'Cockroach Janta Party', hi: 'कॉकरोच जनता पार्टी' },
  'Voice of the Lazy & Unemployed': { en: 'Voice of the Lazy & Unemployed', hi: 'आलसी और बेरोजगारों की आवाज़' },
  'STATE': { en: 'STATE', hi: 'राज्य' },
  'DISTRICT': { en: 'DISTRICT', hi: 'ज़िला' },
  'MEMBER SINCE': { en: 'MEMBER SINCE', hi: 'से सदस्य' },
  'Scan to verify membership': { en: 'Scan to verify membership', hi: 'सदस्यता सत्यापित करने के लिए स्कैन करें' },
  'Under development, not officially recognised': { en: 'Under development, not officially recognised', hi: 'विकासाधीन, आधिकारिक तौर पर मान्यता प्राप्त नहीं' },
  'ACTIVE': { en: 'ACTIVE', hi: 'सक्रिय' },
  'Share Card': { en: 'Share Card', hi: 'कार्ड साझा करें' },
  'Download Card': { en: 'Download Card', hi: 'कार्ड डाउनलोड करें' },
  'Membership card downloaded to your device.': { en: 'Membership card downloaded to your device.', hi: 'सदस्यता कार्ड आपके डिवाइस पर डाउनलोड हो गया।' },
  'This is your official digital membership card. Present it at CJP events and use the QR code for verification.': { en: 'This is your official digital membership card. Present it at CJP events and use the QR code for verification.', hi: 'यह आपका आधिकारिक डिजिटल सदस्यता कार्ड है। इसे CJP कार्यक्रमों में प्रस्तुत करें और सत्यापन के लिए QR कोड का उपयोग करें।' },

  // About Screen
  'COCKROACH JANTA PARTY': { en: 'COCKROACH JANTA PARTY', hi: 'कॉकरोच जनता पार्टी' },
  'EST. 2026': { en: 'EST. 2026', hi: 'स्थापना 2026' },
  'Cockroach Janta Party (CJP) is a movement for the Gen Z, by the Gen Z. We are dedicated to bringing transparency, resilience, and true democracy to the people. Just like a cockroach survives every catastrophe, our resolve to bring change is indestructible!': { en: 'Cockroach Janta Party (CJP) is a movement for the Gen Z, by the Gen Z. We are dedicated to bringing transparency, resilience, and true democracy to the people. Just like a cockroach survives every catastrophe, our resolve to bring change is indestructible!', hi: 'कॉकरोच जनता पार्टी (CJP) जेन जेड के लिए, जेन जेड का एक आंदोलन है। हम लोगों में पारदर्शिता, लचीलापन और सच्चा लोकतंत्र लाने के लिए समर्पित हैं। जिस तरह एक कॉकरोच हर आपदा में जीवित रहता है, उसी तरह बदलाव लाने का हमारा संकल्प अविनाशी है!' },
  'Our Vision': { en: 'Our Vision', hi: 'हमारा विजन' },
  'To empower the youth and reshape the future of politics with bold ideas, digital innovation, and relentless ground action.': { en: 'To empower the youth and reshape the future of politics with bold ideas, digital innovation, and relentless ground action.', hi: 'युवाओं को सशक्त बनाना और साहसिक विचारों, डिजिटल नवाचार और अथक जमीनी कार्रवाई के साथ राजनीति के भविष्य को नया आकार देना।' },
  'Contact Us': { en: 'Contact Us', hi: 'संपर्क करें' },

  // Notifications
  'Notifications': { en: 'Notifications', hi: 'नोटिफिकेशन' },
  'No Notifications': { en: 'No Notifications', hi: 'कोई नोटिफिकेशन नहीं' },
  'You\'re all caught up! Check back later.': { en: 'You\'re all caught up! Check back later.', hi: 'आप बिल्कुल अप-टू-डेट हैं! बाद में वापस आएं।' },
  'Just now': { en: 'Just now', hi: 'अभी-अभी' },
  'm ago': { en: 'm ago', hi: ' मिनट पहले' },
  'h ago': { en: 'h ago', hi: ' घंटे पहले' },
  'd ago': { en: 'd ago', hi: ' दिन पहले' },
  'min ago': { en: 'min ago', hi: 'मिनट पहले' },
  'hours ago': { en: 'hours ago', hi: 'घंटे पहले' },
  'days ago': { en: 'days ago', hi: 'दिन पहले' },

  // Alerts & Common Event/Campaign Create
  'Login Required': { en: 'Login Required', hi: 'लॉगिन आवश्यक है' },
  'You must be logged in to create an event.': { en: 'You must be logged in to create an event.', hi: 'इवेंट बनाने के लिए आपको लॉग इन होना चाहिए।' },
  'You must be logged in to create a campaign.': { en: 'You must be logged in to create a campaign.', hi: 'अभियान बनाने के लिए आपको लॉग इन होना चाहिए।' },
  'Missing Fields': { en: 'Missing Fields', hi: 'आवश्यक जानकारी गायब है' },
  'Please fill in all required fields.': { en: 'Please fill in all required fields.', hi: 'कृपया सभी आवश्यक जानकारी भरें।' },
  'Event Updated!': { en: 'Event Updated!', hi: 'इवेंट अपडेट किया गया!' },
  'Your event has been updated.': { en: 'Your event has been updated.', hi: 'आपका इवेंट अपडेट कर दिया गया है।' },
  'OK': { en: 'OK', hi: 'ठीक है' },
  'Event Created!': { en: 'Event Created!', hi: 'इवेंट बनाया गया!' },
  'Your event is now live.': { en: 'Your event is now live.', hi: 'आपका इवेंट अब लाइव है।' },
  'Error': { en: 'Error', hi: 'त्रुटि' },
  'Could not create event.': { en: 'Could not create event.', hi: 'इवेंट नहीं बनाया जा सका।' },
  'Could not create campaign.': { en: 'Could not create campaign.', hi: 'अभियान नहीं बनाया जा सका।' },

  // Create Campaign
  'Edit Campaign': { en: 'Edit Campaign', hi: 'अभियान संपादित करें' },
  'Create Campaign': { en: 'Create Campaign', hi: 'अभियान बनाएं' },
  '📢 Start a campaign to mobilize members for a specific cause.': { en: '📢 Start a campaign to mobilize members for a specific cause.', hi: '📢 किसी विशेष उद्देश्य के लिए सदस्यों को संगठित करने हेतु एक अभियान शुरू करें।' },
  'Campaign Title *': { en: 'Campaign Title *', hi: 'अभियान का शीर्षक *' },
  'A catchy title for your campaign': { en: 'A catchy title for your campaign', hi: 'आपके अभियान के लिए एक आकर्षक शीर्षक' },
  'Participant Target *': { en: 'Participant Target *', hi: 'प्रतिभागी का लक्ष्य *' },
  'e.g. 5000': { en: 'e.g. 5000', hi: 'उदा. 5000' },
  'Update Campaign': { en: 'Update Campaign', hi: 'अभियान अपडेट करें' },
  'Campaign Guidelines': { en: 'Campaign Guidelines', hi: 'अभियान के दिशानिर्देश' },
  'Creating a Campaign': { en: 'Creating a Campaign', hi: 'एक अभियान बनाना' },
  'Titles and descriptions should be clear and concise.': { en: 'Titles and descriptions should be clear and concise.', hi: 'शीर्षक और विवरण स्पष्ट और संक्षिप्त होने चाहिए।' },
  'A campaign target defines how many participants you aim to mobilize.': { en: 'A campaign target defines how many participants you aim to mobilize.', hi: 'एक अभियान लक्ष्य निर्धारित करता है कि आप कितने प्रतिभागियों को संगठित करने का लक्ष्य रखते हैं।' },
  'Relevant images can significantly boost engagement.': { en: 'Relevant images can significantly boost engagement.', hi: 'प्रासंगिक छवियां जुड़ाव को काफी बढ़ा सकती हैं।' },
  'You can edit or delete your campaign later if needed.': { en: 'You can edit or delete your campaign later if needed.', hi: 'यदि आवश्यकता हो तो आप बाद में अपना अभियान संपादित या हटा सकते हैं।' },
  'All campaigns must adhere to our community guidelines. Campaigns promoting hate speech, violence, or misinformation will be removed.': { en: 'All campaigns must adhere to our community guidelines. Campaigns promoting hate speech, violence, or misinformation will be removed.', hi: 'सभी अभियानों को हमारे सामुदायिक दिशानिर्देशों का पालन करना होगा। अभद्र भाषा, हिंसा या गलत सूचना को बढ़ावा देने वाले अभियान हटा दिए जाएंगे।' },
  'Invalid Target': { en: 'Invalid Target', hi: 'अमान्य लक्ष्य' },
  'Please enter a valid target number.': { en: 'Please enter a valid target number.', hi: 'कृपया एक मान्य लक्ष्य संख्या दर्ज करें।' },
  'Campaign Updated!': { en: 'Campaign Updated!', hi: 'अभियान अपडेट किया गया!' },
  'Your campaign has been updated.': { en: 'Your campaign has been updated.', hi: 'आपका अभियान अपडेट कर दिया गया है।' },
  'Campaign Created!': { en: 'Campaign Created!', hi: 'अभियान बनाया गया!' },
  'Your campaign is now live.': { en: 'Your campaign is now live.', hi: 'आपका अभियान अब लाइव है।' },

  // Report Modal
  'Report Content': { en: 'Report Content', hi: 'सामग्री की रिपोर्ट करें' },
  'Why are you reporting this? Your report is anonymous.': { en: 'Why are you reporting this? Your report is anonymous.', hi: 'आप इसकी रिपोर्ट क्यों कर रहे हैं? आपकी रिपोर्ट गुमनाम है।' },
  'Spam': { en: 'Spam', hi: 'स्पैम' },
  'Hate Speech': { en: 'Hate Speech', hi: 'घृणास्पद भाषण' },
  'Harassment': { en: 'Harassment', hi: 'उत्पीड़न' },
  'Fake Information': { en: 'Fake Information', hi: 'फ़र्ज़ी जानकारी' },
  'Violence': { en: 'Violence', hi: 'हिंसा' },
  'Other': { en: 'Other', hi: 'अन्य' },
  'Additional Details (Optional)': { en: 'Additional Details (Optional)', hi: 'अतिरिक्त विवरण (वैकल्पिक)' },
  'Provide any additional context...': { en: 'Provide any additional context...', hi: 'कोई अतिरिक्त संदर्भ प्रदान करें...' },
  'Submit Report': { en: 'Submit Report', hi: 'रिपोर्ट जमा करें' },

  // Tabs



  // Privacy Policy & Terms
  'Last Updated: May 2026': { en: 'Last Updated: May 2026', hi: 'अंतिम अद्यतन: मई 2026' },
  'IMPORTANT DISCLAIMER': { en: 'IMPORTANT DISCLAIMER', hi: 'महत्वपूर्ण अस्वीकरण' },
  'The Cockroach Janta Party (CJP) application is strictly a platform for support, events, campaigns, and community engagement. We do not have any hidden political agenda. We will never sell, misuse, or unfairly distribute your data.': { en: 'The Cockroach Janta Party (CJP) application is strictly a platform for support, events, campaigns, and community engagement. We do not have any hidden political agenda. We will never sell, misuse, or unfairly distribute your data.', hi: 'कॉकरोच जनता पार्टी (CJP) ऐप पूरी तरह से समर्थन, इवेंट्स, अभियानों और सामुदायिक जुड़ाव के लिए एक मंच है। हमारा कोई छिपा हुआ राजनीतिक एजेंडा नहीं है। हम आपके डेटा को कभी बेचेंगे, दुरुपयोग नहीं करेंगे, या अनुचित रूप से वितरित नहीं करेंगे।' },
  '1. Information We Collect': { en: '1. Information We Collect', hi: '1. हमारे द्वारा एकत्रित की जाने वाली जानकारी' },
  'privacy_p1': { 
    en: 'We collect basic information such as your Name, Date of Birth, State, District, and any media you choose to upload (such as profile pictures). This allows us to verify memberships, issue your virtual Membership Card, and curate local events. We DO NOT collect sensitive identifiers without explicit consent.', 
    hi: 'हम बुनियादी जानकारी जैसे आपका नाम, जन्म तिथि, राज्य, जिला और आपके द्वारा अपलोड किए गए मीडिया (जैसे प्रोफ़ाइल चित्र) एकत्र करते हैं। यह हमें सदस्यता सत्यापित करने, आपका वर्चुअल सदस्यता कार्ड जारी करने और स्थानीय कार्यक्रमों को व्यवस्थित करने की अनुमति देता है। हम स्पष्ट सहमति के बिना संवेदनशील पहचानकर्ता एकत्र नहीं करते हैं।' 
  },
  '2. How We Use Your Data': { en: '2. How We Use Your Data', hi: '2. हम आपके डेटा का उपयोग कैसे करते हैं' },
  'privacy_p2': { 
    en: 'Your data is primarily used to provide you a personalized feed, allow participation in localized campaigns, and notify you of events in your District. We also use this data to ensure the safety of our community by preventing spam and duplicate accounts.', 
    hi: 'आपके डेटा का उपयोग मुख्य रूप से आपको एक वैयक्तिकृत फ़ीड प्रदान करने, स्थानीय अभियानों में भागीदारी की अनुमति देने और आपको आपके जिले के कार्यक्रमों की सूचना देने के लिए किया जाता है। हम स्पैम और डुप्लिकेट खातों को रोककर अपने समुदाय की सुरक्षा सुनिश्चित करने के लिए भी इस डेटा का उपयोग करते हैं।' 
  },
  '3. Third-Party Services': { en: '3. Third-Party Services', hi: '3. तृतीय-पक्ष सेवाएँ' },
  'privacy_p3': { 
    en: 'To provide a seamless experience, we use trusted third-party services. Firebase Authentication is used to securely manage your login sessions and protect your identity. Cloudinary is used to securely host and deliver images and media you upload. We do not sell your data to any external advertising agencies.', 
    hi: 'एक निर्बाध अनुभव प्रदान करने के लिए, हम विश्वसनीय तृतीय-पक्ष सेवाओं का उपयोग करते हैं। आपके लॉगिन सत्रों को सुरक्षित रूप से प्रबंधित करने और आपकी पहचान की सुरक्षा के लिए फायरबेस प्रमाणीकरण का उपयोग किया जाता है। मीडिया को सुरक्षित रूप से होस्ट करने के लिए क्लाउडिनरी का उपयोग किया जाता है। हम आपका डेटा किसी भी विज्ञापन एजेंसी को नहीं बेचते हैं।' 
  },
  '4. Data Security': { en: '4. Data Security', hi: '4. डेटा सुरक्षा' },
  'privacy_p4': { 
    en: 'We employ industry-standard security measures, including HTTPS encryption and secure cloud database rules, to protect your personal information against unauthorized access, alteration, or destruction. However, no digital platform is 100% secure, and we urge you to use strong passwords.', 
    hi: 'हम आपकी व्यक्तिगत जानकारी को अनधिकृत पहुंच से बचाने के लिए उद्योग-मानक सुरक्षा उपायों का उपयोग करते हैं, जिनमें एन्क्रिप्शन और सुरक्षित क्लाउड डेटाबेस नियम शामिल हैं। हालांकि, कोई भी डिजिटल प्लेटफॉर्म 100% सुरक्षित नहीं है, और हम आपसे मजबूत पासवर्ड का उपयोग करने का आग्रह करते हैं।' 
  },
  '5. Your Rights & Account Deletion': { en: '5. Your Rights & Account Deletion', hi: '5. आपके अधिकार और खाता हटाना' },
  'privacy_p5': { 
    en: 'You have full control over your data. You have the right to revoke your membership and delete all your data at any time via the Settings screen. Once deleted, all associated content (including your posts and comments) is permanently wiped from our active databases.', 
    hi: 'आपके डेटा पर आपका पूर्ण नियंत्रण है। आपको सेटिंग्स स्क्रीन के माध्यम से किसी भी समय अपनी सदस्यता रद्द करने और अपना सारा डेटा हटाने का अधिकार है। एक बार हटाए जाने के बाद, सभी संबंधित सामग्री हमारे सक्रिय डेटाबेस से स्थायी रूप से मिटा दी जाती है।' 
  },
  '6. Contact Us': { en: '6. Contact Us', hi: '6. हमसे संपर्क करें' },
  'If you have questions about your privacy, you can reach out directly to the developer team at tech.cockroach@gmail.com.': { en: 'If you have questions about your privacy, you can reach out directly to the developer team at tech.cockroach@gmail.com.', hi: 'यदि आपकी गोपनीयता के बारे में आपके कोई प्रश्न हैं, तो आप सीधे डेवलपर टीम से tech.cockroach@gmail.com पर संपर्क कर सकते हैं।' },
  '*Disclaimer: Social media links may change or update over time. Please refer to our official website (www.cockroachjantaparty.com) for the most up-to-date information.': { en: '*Disclaimer: Social media links may change or update over time. Please refer to our official website (www.cockroachjantaparty.com) for the most up-to-date information.', hi: '*अस्वीकरण: सोशल मीडिया लिंक समय के साथ बदल या अपडेट हो सकते हैं। कृपया नवीनतम जानकारी के लिए हमारी आधिकारिक वेबसाइट (www.cockroachjantaparty.com) देखें।' },
  
  'Terms & Conditions': { en: 'Terms & Conditions', hi: 'नियम और शर्तें' },
  '1. Acceptance of Terms': { en: '1. Acceptance of Terms', hi: '1. शर्तों की स्वीकृति' },
  'terms_p1': { 
    en: 'By downloading, installing, or using the Cockroach Janta Party (CJP) App, you agree to be bound by these Terms of Service. If you disagree with any part of these terms, please do not use the application.', 
    hi: 'कॉकरोच जनता पार्टी (CJP) ऐप को डाउनलोड, इंस्टॉल या उपयोग करके, आप इन सेवा की शर्तों से बाध्य होने के लिए सहमत हैं। यदि आप इन शर्तों के किसी भी हिस्से से असहमत हैं, तो कृपया एप्लिकेशन का उपयोग न करें।' 
  },
  '2. Membership & Eligibility': { en: '2. Membership & Eligibility', hi: '2. सदस्यता और पात्रता' },
  'terms_p2': { 
    en: 'Membership to the CJP is free, lifelong, and currently limited to individuals who meet our age requirements. Your membership is a privilege and is revocable if you are found to be acting against the core principles of the party.', 
    hi: 'CJP की सदस्यता मुफ्त और आजीवन है। आपकी सदस्यता एक विशेषाधिकार है और यदि आप पार्टी के मूल सिद्धांतों के खिलाफ काम करते पाए जाते हैं तो इसे रद्द किया जा सकता है।' 
  },
  '3. Code of Conduct': { en: '3. Code of Conduct', hi: '3. आचार संहिता' },
  'terms_p3': { 
    en: 'We foster a community of respect and progress. You must adhere to our community guidelines, which strictly prohibit hate speech, harassment, violence, explicit content, spam, and the spread of deliberate misinformation. Violators will face immediate account termination.', 
    hi: 'हम सम्मान और प्रगति के समुदाय को बढ़ावा देते हैं। आपको हमारे सामुदायिक दिशानिर्देशों का पालन करना चाहिए, जो घृणास्पद भाषण, उत्पीड़न, हिंसा, अश्लील सामग्री, स्पैम और जानबूझकर गलत सूचना फैलाने पर सख्ती से रोक लगाते हैं। उल्लंघन करने वालों का खाता तुरंत समाप्त कर दिया जाएगा।' 
  },
  '4. User Generated Content': { en: '4. User Generated Content', hi: '4. उपयोगकर्ता द्वारा उत्पन्न सामग्री' },
  'terms_p4': { 
    en: 'You retain ownership of the content you post, but you grant CJP a license to use, display, and distribute it within the platform. You are solely responsible for your content. CJP reserves the right to moderate, hide, or remove any post, campaign, or petition that violates our safety guidelines.', 
    hi: 'आपके द्वारा पोस्ट की गई सामग्री का स्वामित्व आपके पास रहता है, लेकिन आप CJP को प्लेटफ़ॉर्म के भीतर इसका उपयोग करने और प्रदर्शित करने का लाइसेंस प्रदान करते हैं। CJP को किसी भी पोस्ट या अभियान को हटाने का अधिकार सुरक्षित है जो हमारे सुरक्षा दिशानिर्देशों का उल्लंघन करता है।' 
  },
  '5. Intellectual Property': { en: '5. Intellectual Property', hi: '5. बौद्धिक संपदा' },
  'terms_p5': { 
    en: 'The CJP logo, app design, code, and official promotional materials are the intellectual property of the Cockroach Janta Party. You may not copy, modify, or distribute our intellectual property without prior written consent.', 
    hi: 'CJP लोगो, ऐप डिज़ाइन, कोड और आधिकारिक प्रचार सामग्री कॉकरोच जनता पार्टी की बौद्धिक संपदा हैं। आप पूर्व लिखित सहमति के बिना हमारी बौद्धिक संपदा की प्रतिलिपि या वितरण नहीं कर सकते हैं।' 
  },
  '6. Limitation of Liability': { en: '6. Limitation of Liability', hi: '6. देयता की सीमा' },
  'terms_p6': { 
    en: 'The developers, founders, and creators of CJP are not liable for any direct, indirect, or incidental damages arising from the use or inability to use this application. The platform is provided on an "as is" and "as available" basis without warranties of any kind.', 
    hi: 'CJP के डेवलपर्स और संस्थापक इस एप्लिकेशन के उपयोग से उत्पन्न होने वाले किसी भी नुकसान के लिए उत्तरदायी नहीं हैं। प्लेटफ़ॉर्म "जैसा है" और "जैसा उपलब्ध है" के आधार पर बिना किसी वारंटी के प्रदान किया जाता है।' 
  },
  '7. Contact Us': { en: '7. Contact Us', hi: '7. हमसे संपर्क करें' },
  'If you have questions about these Terms, you can reach out directly to the developer team at tech.cockroach@gmail.com.': { en: 'If you have questions about these Terms, you can reach out directly to the developer team at tech.cockroach@gmail.com.', hi: 'यदि इन शर्तों के बारे में आपके कोई प्रश्न हैं, तो आप सीधे डेवलपर टीम से tech.cockroach@gmail.com पर संपर्क कर सकते हैं।' },
  
  // Help Center FAQs
  'Help Center': { en: 'Help Center', hi: 'सहायता केंद्र' },
  'How can we help you?': { en: 'How can we help you?', hi: 'हम आपकी कैसे मदद कर सकते हैं?' },
  'Browse through our frequently asked questions below.': { en: 'Browse through our frequently asked questions below.', hi: 'नीचे हमारे अक्सर पूछे जाने वाले प्रश्नों को देखें।' },
  'Still need help?': { en: 'Still need help?', hi: 'क्या अभी भी मदद चाहिए?' },
  'Our support team is always here to assist you.': { en: 'Our support team is always here to assist you.', hi: 'हमारी सहायता टीम हमेशा आपकी सहायता के लिए यहाँ है।' },
  
  'faq_q1': { en: 'What is Cockroach Janta Party (CJP)?', hi: 'कॉकरोच जनता पार्टी (CJP) क्या है?' },
  'faq_a1': { en: 'CJP is a movement focused on bringing true transparency, resilience, and community empowerment to local politics. We aim to amplify your voice and solve real on-ground issues through active campaigns.', hi: 'CJP स्थानीय राजनीति में वास्तविक पारदर्शिता और सामुदायिक सशक्तिकरण लाने पर केंद्रित एक आंदोलन है। हमारा उद्देश्य आपकी आवाज़ को बुलंद करना और सक्रिय अभियानों के माध्यम से वास्तविक जमीनी मुद्दों को हल करना है।' },
  'faq_q2': { en: 'How do I become a member and get my ID card?', hi: 'मैं सदस्य कैसे बनूं और अपना आईडी कार्ड कैसे प्राप्त करूं?' },
  'faq_a2': { en: 'Membership is completely free. Simply download the app, complete your profile details (Name, State, District, and Photo), and your digital Membership Card will be generated automatically in the Profile tab.', hi: 'सदस्यता पूरी तरह से निःशुल्क है। बस ऐप डाउनलोड करें, अपना प्रोफ़ाइल विवरण पूरा करें, और आपका डिजिटल सदस्यता कार्ड प्रोफ़ाइल टैब में स्वचालित रूप से बन जाएगा।' },
  'faq_q3': { en: 'How does the home feed work?', hi: 'होम फ़ीड कैसे काम करता है?' },
  'faq_a3': { en: 'The home feed displays the latest campaigns, petitions, and events relevant to your selected District and State. You can engage with posts by supporting them, commenting, or sharing them.', hi: 'होम फ़ीड आपके चयनित जिले और राज्य से संबंधित नवीनतम अभियान, याचिकाएं और ईवेंट प्रदर्शित करता है। आप पोस्ट का समर्थन करके, टिप्पणी करके या साझा करके जुड़ सकते हैं।' },
  'faq_q4': { en: 'Can I create my own campaign?', hi: 'क्या मैं अपना खुद का अभियान बना सकता हूँ?' },
  'faq_a4': { en: 'Yes! Any verified member can create a campaign to raise awareness about a local issue. Go to the Campaigns tab, click the "+" button, provide details, upload photos, and publish.', hi: 'हाँ! कोई भी सत्यापित सदस्य स्थानीय मुद्दे के बारे में जागरूकता बढ़ाने के लिए एक अभियान बना सकता है। अभियान टैब पर जाएं, "+" बटन पर क्लिक करें, विवरण प्रदान करें और प्रकाशित करें।' },
  'faq_q5': { en: 'How do I find events near me?', hi: 'मैं अपने आस-पास के ईवेंट कैसे ढूंढूं?' },
  'faq_a5': { en: 'The Events tab lists upcoming community gatherings, protests, and volunteer drives based on your location. You can RSVP directly from the app to receive updates.', hi: 'ईवेंट टैब आपके स्थान के आधार पर आगामी सामुदायिक समारोहों, विरोध प्रदर्शनों और स्वयंसेवक अभियानों को सूचीबद्ध करता है। आप अपडेट प्राप्त करने के लिए ऐप से सीधे RSVP कर सकते हैं।' },
  'faq_q6': { en: 'What happens when a petition reaches its signature goal?', hi: 'जब कोई याचिका अपने हस्ताक्षर लक्ष्य तक पहुँच जाती है तो क्या होता है?' },
  'faq_a6': { en: 'Once a petition hits its target, it is officially escalated by the CJP leadership team to relevant local authorities or government bodies to demand action.', hi: 'एक बार जब कोई याचिका अपने लक्ष्य तक पहुँच जाती है, तो कार्रवाई की मांग करने के लिए CJP नेतृत्व टीम द्वारा इसे आधिकारिक तौर पर संबंधित स्थानीय अधिकारियों या सरकारी निकायों को भेज दिया जाता है।' },
  'faq_q7': { en: 'How can I volunteer for CJP?', hi: 'मैं CJP के लिए स्वयंसेवक कैसे बन सकता हूँ?' },
  'faq_a7': { en: 'You can apply to be a volunteer through the Volunteer Dashboard. Volunteers help organize local events, manage campaigns, and spread awareness. Active volunteers earn special badges.', hi: 'आप स्वयंसेवक डैशबोर्ड के माध्यम से आवेदन कर सकते हैं। स्वयंसेवक स्थानीय कार्यक्रमों को व्यवस्थित करने, अभियानों का प्रबंधन करने और जागरूकता फैलाने में मदद करते हैं।' },
  'faq_q8': { en: 'Can I change my name or district after signing up?', hi: 'क्या मैं साइन अप करने के बाद अपना नाम या जिला बदल सकता हूँ?' },
  'faq_a8': { en: 'Yes, you can edit your profile details anytime by going to Settings > Edit Profile. Note that changing your district will update your localized feed.', hi: 'हाँ, आप सेटिंग > प्रोफ़ाइल संपादित करें में जाकर किसी भी समय अपना प्रोफ़ाइल विवरण संपादित कर सकते हैं। ध्यान दें कि अपना जिला बदलने से आपका स्थानीयकृत फ़ीड अपडेट हो जाएगा।' },
  'faq_q9': { en: 'Is my personal data safe?', hi: 'क्या मेरा व्यक्तिगत डेटा सुरक्षित है?' },
  'faq_a9': { en: 'Absolutely. We use industry-standard encryption and secure cloud servers. We do not sell your data to third parties. For more details, read our Privacy Policy in the Settings.', hi: 'बिल्कुल। हम उद्योग-मानक एन्क्रिप्शन और सुरक्षित क्लाउड सर्वर का उपयोग करते हैं। हम आपका डेटा तीसरे पक्ष को नहीं बेचते हैं। अधिक जानकारी के लिए, हमारी गोपनीयता नीति पढ़ें।' },
  'faq_q10': { en: 'The app is crashing or I found a bug. What do I do?', hi: 'ऐप क्रैश हो रहा है या मुझे बग मिला है। मैं क्या करूँ?' },
  'faq_a10': { en: 'Please ensure you have the latest version of the app installed. If the issue persists, use the "Contact Support" button below or email us directly at tech.cockroach@gmail.com.', hi: 'कृपया सुनिश्चित करें कि आपने ऐप का नवीनतम संस्करण इंस्टॉल किया है। यदि समस्या बनी रहती है, तो नीचे "संपर्क समर्थन" बटन का उपयोग करें या हमें ईमेल करें।' },
};

export const useTranslation = (overrideLang?: 'en' | 'hi') => {
  const storeLanguage = useLanguageStore(state => state.language);
  const language = overrideLang || storeLanguage;

  const t = (key: string): string => {
    if (!translations[key]) {
      // Fallback to key if not translated
      return key;
    }
    return translations[key][language] || translations[key].en || key;
  };

  return { t, language };
};
