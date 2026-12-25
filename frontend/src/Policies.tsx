import { type Language, type Text } from './i18n';

type Page = 'privacy' | 'terms' | 'cookies';
type Section = [string,string];
const content: Record<Language,Record<Page,Section[]>> = {
  en:{
    privacy:[
      ['Overview','This policy explains how Mircha Bete handles information when you browse rental listings and compare rents.'],
      ['Information used','Your browser stores preferences, saved listings and your guest session on this device. Search terms and rent-check inputs are sent to the rental service to return results.'],
      ['How information is used','We use this information to display relevant results, remember your choices, maintain the service and respond to requests. We do not ask for payment details to browse listings.'],
      ['Other services','Original listing links take you to independent websites with their own policies. Maps may request tiles from OpenStreetMap.'],
      ['Storage and choices','Browser storage remains on your device until you clear it or remove saved items. You can change preferences or clear site data in your browser. Service-side retention depends on the connected service.'],
      ['Questions','For questions about a listing, use its original source link. A platform privacy contact has not yet been published.']
    ],
    terms:[
      ['Using Mircha Bete','Mircha Bete helps you explore rental adverts and compare asking rents. Use the service lawfully and provide accurate information when using its forms.'],
      ['Listings and comparisons','Listings come from independent sources and may be incomplete, outdated or withdrawn. Rent comparisons describe the available sample and do not guarantee a property’s value or availability. Example data is identified in the interface.'],
      ['Independent agreements','Mircha Bete does not act as a party to rental agreements. Confirm the property, price and terms directly with the source before making arrangements.'],
      ['Acceptable use','Do not misuse the service, interfere with other users or submit unlawful content. Respect the rights of listing owners and other creators.'],
      ['Availability and changes','Features may change or be temporarily unavailable. To the extent permitted by applicable law, the service is provided without a guarantee of uninterrupted access or complete accuracy.'],
      ['External links','Third-party sites operate under their own terms. Review those terms before using their services.']
    ],
    cookies:[
      ['What this covers','This policy explains the browser storage used by Mircha Bete and how you can manage it.'],
      ['Essential storage','The app uses browser storage to remember your language, theme, guest session and saved listings. These preferences support the features you choose to use.'],
      ['External content','Map tiles and external listing pages are provided by other services. Those services may use cookies or similar technologies under their own policies.'],
      ['Managing storage','You can remove saved listings within the app or clear this site’s data in your browser settings. Clearing site data may reset your preferences and guest session.'],
      ['Changes','We may update this policy when storage features change. The date above shows the latest revision.']
    ]
  },
  am:{
    privacy:[
      ['አጠቃላይ መረጃ','ይህ ፖሊሲ የኪራይ ቤቶችን ሲመለከቱ፣ ዋጋ ሲያነጻጽሩ  መረጃዎ እንዴት እንደሚጠቀም ያብራራል።'],
      ['የሚጠቀሙ መረጃዎች','አሳሽዎ ምርጫዎችን፣ የተቀመጡ ቤቶችን እና የእንግዳ ጊዜያዊ ሁኔታን በመሣሪያዎ ያስቀምጣል። የፍለጋ እና የኪራይ ጥያቄዎች ወደ አገልግሎቱ ይላካሉ።'],
      ['የመረጃ አጠቃቀም','መረጃው ውጤቶችን ለማሳየት፣ ምርጫዎችን ለማስታወስ እና ለጥያቄዎች ምላሽ ለመስጠት ይጠቅማል። ቤቶችን ለማየት የክፍያ መረጃ አያስፈልግም።'],
      ['ሌሎች አገልግሎቶች','ዋና ማስታወቂያዎች ወደ ሌሎች ድረ ገጾች ይወስዳሉ። ካርታዎች ከOpenStreetMap መረጃ ሊጭኑ ይችላሉ።'],
      ['ማከማቻና ምርጫዎች','የአሳሽ መረጃን እስኪያጸዱ ድረስ በመሣሪያዎ ይቆያል። ምርጫዎችን መቀየር ወይም የድረ ገጹን መረጃ ማጽዳት ይችላሉ።'],
      ['ጥያቄዎች','ስለ ቤት ጥያቄ ካለዎት ዋናውን ማስታወቂያ ይክፈቱ። የድረ ገጹ የግላዊነት መገናኛ ገና አልታተመም።']
    ],
    terms:[
      ['አገልግሎቱን መጠቀም','ምርጫ ቤቴ የኪራይ ማስታወቂያዎችን ለማየትና ዋጋዎችን ለማነጻጸር ይረዳል። አገልግሎቱን በሕጋዊ መንገድ ይጠቀሙ።'],
      ['ማስታወቂያዎችና ንጽጽር','መረጃው ከሌሎች ምንጮች ይመጣል፤ ያረጀ ወይም ያልተሟላ ሊሆን ይችላል። ንጽጽሩ የቤት ዋጋን ወይም መገኘትን አያረጋግጥም። የምሳሌ መረጃ በገጹ ይለያል።'],
      ['የኪራይ ስምምነት','ምርጫ ቤቴ የኪራይ ስምምነት አካል አይደለም። ቤቱን፣ ዋጋውን እና ውሉን ከምንጩ ጋር ያረጋግጡ።'],
      ['ተገቢ አጠቃቀም','አገልግሎቱን አያውኩ፤ ሕገወጥ ይዘት አያቅርቡ። የሌሎችን መብት ያክብሩ።'],
      ['ለውጦችና መገኘት','አገልግሎቱ ሊቀየር ወይም ለጊዜው ላይገኝ ይችላል። የሌሎች ድረ ገጾች የራሳቸው ውሎች አሏቸው።']
    ],
    cookies:[
      ['አጠቃላይ መረጃ','ይህ ፖሊሲ የአሳሽ ማከማቻ አጠቃቀምንና ማስተዳደርን ያብራራል።'],
      ['አስፈላጊ ማከማቻ','ቋንቋ፣ ገጽታ፣ የእንግዳ ሁኔታ እና የተቀመጡ ቤቶች በአሳሽዎ ይቀመጣሉ።'],
      ['የሌሎች አገልግሎቶች','የካርታ እና የዋና ማስታወቂያ ገጾች ኩኪዎችን ሊጠቀሙ ይችላሉ።'],
      ['ማከማቻን ማስተዳደር','የተቀመጡ ቤቶችን ከመተግበሪያው ማስወገድ ወይም በአሳሽ ቅንብሮች የድረ ገጹን መረጃ ማጽዳት ይችላሉ።'],
      ['ለውጦች','የማከማቻ አጠቃቀም ሲቀየር ፖሊሲው ሊዘመን ይችላል።']
    ]
  }
};
export function PolicyPage({ page, lang, t }: { page:Page; lang:Language; t:Text }) {
  const title = page === 'privacy' ? t.policy : page === 'terms' ? t.terms : t.cookies;
  return <article className="mb-policy-page">
    <div className="mb-policy-heading"><p>{t.brand}</p><h1>{title}</h1><span>{t.policyUpdated}</span></div>
    {content[lang][page].map(([heading,body],i) => <section key={heading}><h2>{i+1}. {heading}</h2><p>{body}</p></section>)}
  </article>;
}

