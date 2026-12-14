// Pages containing the photographs used for the exterior studies.
// Photos remain on the original sites.
const local=new Map([
 'The Silo','Shields Library','Mrak Hall','Memorial Union','Mondavi Center',
 'Bainer Hall','Activities and Recreation Center','Kemper Hall','Student Community Center',
 'Dutton Hall','Wellman Hall','Hart Hall','Walker Hall','Haring Hall','Hickey Gym',
 'Kerr Hall','Briggs Hall','King Hall','Wickson Hall','Hutchison Hall','Young Hall',
 'Hunt Hall','Cruess Hall','Wright Hall','Giedt Hall','Segundo Dining Commons',
 'Robbins Hall','Freeborn Hall','Chemistry Annex','Putah Creek Lodge','The Quad'
].map(name=>[name,name]))
for(const [n,p] of Object.entries({
 'Chemistry':'Chemistry Building','Social Sciences & Humanities':'Social Sciences and Humanities Building',
 'Academic Surge Building':'Academic Surge','Tercero Community':'Tercero','Maria Manetti Shrem Art Hall':'Art Building',
 'UC Davis Health Stadium':'Aggie Stadium','UC Davis Arboretum':'Arboretum','Silo South':'The Silo'
}))local.set(n,p)
export function reference(place){
 if(place.n==='University Credit Union Center')return 'https://www.ucdavis.edu/news/university-credit-union-center-signage-goes'
 if(place.n.startsWith('Russell Park'))return 'https://localwiki.org/davis/Russell_Park'
 if(['Meyer Hall','Tupper Hall','California Hall'].includes(place.n))return 'https://localwiki.org/davis/'+place.n.replaceAll(' ','_')
 if(place.farm?.nursery)return 'https://caes.ucdavis.edu/research/facilities/greenhouses'
 if(place.n.startsWith('Orchard Park '))return 'https://housing.ucdavis.edu/apartments/orchard-park/'
 if(/^(Shasta|Yosemite|Redwood|Laben|Kearney|Mahogany|Currant|Potter) Hall$/.test(place.n)||/^Segundo (Bixby|Gilmore|Ryerson)$/.test(place.n))
  return 'https://housing.ucdavis.edu/residence-halls/'+place.n.replace('Segundo ','').replace(' Hall','').toLowerCase()+'-hall/'
 if(place.n.endsWith('Footbridge'))return 'https://localwiki.org/davis/Arboretum_Bridges'
 if(place.n.endsWith('Terminal'))return 'https://localwiki.org/davis/Unitrans'
 if(place.n==='Lake Spafford')return 'https://localwiki.org/davis/Lake_Spafford'
 if(place.n==='Redwood Grove')return 'https://publicgarden.ucdavis.edu/waterway-reimagined'
 if(place.n==='UC Davis Health Stadium')return 'https://ucdavisaggies.com/sports/2025/6/17/uc-davis-health-stadium.aspx'
 if(place.n==='Teaching and Learning Complex')return 'https://www.ucdavis.edu/magazine/higher-learning'
 if(place.n==='Schaal Aquatic Center')return 'https://localwiki.org/davis/Schaal_Aquatics_Center'
 if(place.file)return 'https://eggheads.ucdavis.edu/'
 if(place.n==='Manetti Shrem Museum')return 'https://manettishremmuseum.ucdavis.edu/museum-design-21st-century'
 const page=place.n.startsWith('West Village The Green')?'West Village':local.get(place.n)
 return page?'https://localwiki.org/davis/'+encodeURIComponent(page.replaceAll(' ','_')):null
}
