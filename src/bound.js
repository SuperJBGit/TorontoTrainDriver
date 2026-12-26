// What the destination signs say. Imports nothing, so that the tests without a screen can load it
const TO={up:'PEARSON',lsw:'LAKESHORE W',lse:'LAKESHORE E',sto:'STOUFFVILLE',kit:'KITCHENER',mil:'MILTON',bar:'BARRIE'};
/** dir 0 leaves Union. name: the line's own name, for lines not listed here */
export const bound=(id,name,dir,train)=>dir?(train==='up'?'UNION':'UNION STN'):TO[id]??name.toUpperCase();
