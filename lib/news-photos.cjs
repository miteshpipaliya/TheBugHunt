'use strict';
const photos={"AI":[40049040,9028874,8294554],"Startups":[9301316,7888760,8278868],"India":[37088158,31723766,40824576],"Coding":[34803966,34803999,6804613],"Hardware":[6755077,37052613,1448561],"Security":[5380603,19226354,37605911],"Technology":[19226354,5473311,36169770]};
const allowed=new Set(Object.values(photos).flat().map(String));
function photoId(category,key){const list=photos[category]||photos.Technology;let h=2166136261;for(const c of String(key||'')){h=Math.imul(h^c.charCodeAt(0),16777619)}return String(list[(h>>>0)%list.length])}
module.exports={photos,allowed,photoId};
