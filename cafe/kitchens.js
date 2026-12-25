// Five kitchens as plain data. The rules, the view and the menus read the same tables.
//
// cookers  slots with a timer: time to cook, then a while before the food burns
// raw      tapped on the front row, cooks in its cooker
// stock    a machine or a stand that refills by itself
// sets     a dish is put together on a plate, the first part is its base
// direct   a dish that goes from the cooker straight to the guest
// days     what is new on every day; the rest of the menu stays under a lid
export const KITCHENS=[
  {
    id:'japan',name:'Японская',cafe:'Сакура',color:'#f27d9b',
    cookers:{fryer:{time:6,burn:11,name:'Фритюр'},pot:{time:7,burn:13,name:'Кастрюля'}},
    raw:{shrimp:'fryer',noodles:'pot'},
    stock:{tea:{size:3,refill:3.6},mochi:{size:4,refill:5}},
    plates:'board',
    dishes:{
      nigiri:{name:'Нигири',sets:[['rice','salmon'],['rice','egg']]},
      tea:{name:'Зелёный чай',stock:'tea',price:8},
      tempura:{name:'Темпура',direct:'shrimp',price:16},
      roll:{name:'Ролл',sets:[['nori','rice','salmon'],['nori','rice','cucumber']]},
      ramen:{name:'Рамен',sets:[['noodles','egg'],['noodles','onion'],['noodles','egg','onion']]},
      mochi:{name:'Моти',stock:'mochi',price:10}
    },
    parts:{rice:'Рис',salmon:'Лосось',egg:'Яйцо',nori:'Нори',cucumber:'Огурец',noodles:'Лапша',onion:'Зелёный лук',shrimp:'Креветки'},
    back:['tea','fryer','plates','pot','mochi'],
    front:['shrimp','nori','rice','salmon','cucumber','egg','onion','noodles'],
    days:[['nigiri','rice','salmon','tea'],['tempura','shrimp'],['egg','mochi'],['ramen','noodles'],['roll','nori'],['onion'],['cucumber']]
  },
  {
    id:'italy',name:'Итальянская',cafe:'Траттория',color:'#3fae6a',
    cookers:{oven:{time:7,burn:12,name:'Печь'},pot:{time:7,burn:13,name:'Кастрюля'}},
    raw:{calzone:'oven',pasta:'pot'},
    stock:{juice:{size:3,refill:3.6},gelato:{size:4,refill:5}},
    plates:'board',
    dishes:{
      pizza:{name:'Пицца',bake:'oven',sets:[['dough','sauce','cheese'],['dough','sauce','cheese','salami'],['dough','sauce','cheese','mushroom'],['dough','sauce','cheese','salami','basil']]},
      juice:{name:'Апельсиновый сок',stock:'juice',price:8},
      spaghetti:{name:'Паста',sets:[['pasta','sauce'],['pasta','sauce','cheese'],['pasta','sauce','cheese','basil']]},
      calzone:{name:'Кальцоне',direct:'calzone',price:17},
      gelato:{name:'Джелато',stock:'gelato',price:10}
    },
    parts:{dough:'Тесто',sauce:'Томатный соус',cheese:'Сыр',salami:'Салями',mushroom:'Грибы',basil:'Базилик',pasta:'Паста',calzone:'Кальцоне'},
    back:['juice','oven','plates','pot','gelato'],
    front:['calzone','dough','sauce','cheese','salami','mushroom','basil','pasta'],
    days:[['pizza','dough','sauce','cheese','juice'],['spaghetti','pasta'],['salami','gelato'],['calzone'],['mushroom'],['basil']]
  },
  {
    id:'russia',name:'Русская',cafe:'Самовар',color:'#d9423a',
    cookers:{pan:{time:5,burn:10,name:'Сковорода'},pot:{time:7,burn:13,name:'Кастрюля'}},
    raw:{blin:'pan',pelmeni:'pot'},
    stock:{tea:{size:3,refill:3.6},vatrushka:{size:4,refill:5}},
    plates:'plate',
    dishes:{
      blini:{name:'Блины',sets:[['blin'],['blin','jam'],['blin','cream'],['blin','caviar']]},
      tea:{name:'Чай из самовара',stock:'tea',price:8},
      borsch:{name:'Борщ',sets:[['soup'],['soup','cream'],['soup','cream','dill']]},
      dumplings:{name:'Пельмени',sets:[['pelmeni'],['pelmeni','cream'],['pelmeni','cream','dill']]},
      vatrushka:{name:'Ватрушка',stock:'vatrushka',price:10}
    },
    parts:{blin:'Блины',jam:'Варенье',cream:'Сметана',caviar:'Икра',soup:'Борщ',dill:'Укроп',pelmeni:'Пельмени'},
    back:['tea','pan','plates','pot','vatrushka'],
    front:['blin','jam','caviar','soup','cream','dill','pelmeni'],
    days:[['blini','blin','tea'],['jam','borsch','soup'],['cream','vatrushka'],['dumplings','pelmeni'],['dill'],['caviar']]
  },
  {
    id:'turkey',name:'Турецкая',cafe:'Босфор',color:'#1fa3b5',
    cookers:{grill:{time:7,burn:12,name:'Мангал'},oven:{time:7,burn:12,name:'Печь'}},
    raw:{kebab:'grill'},
    stock:{ayran:{size:3,refill:3.6},meat:{size:3,refill:3},baklava:{size:4,refill:5}},
    plates:'plate',
    dishes:{
      doner:{name:'Дёнер',sets:[['lavash','meat'],['lavash','meat','salad'],['lavash','meat','tomato'],['lavash','meat','salad','tomato'],['lavash','meat','salad','tomato','sauce']]},
      ayran:{name:'Айран',stock:'ayran',price:8},
      kebab:{name:'Кебаб',direct:'kebab',price:17},
      pide:{name:'Пиде',bake:'oven',sets:[['boat','cheese'],['boat','cheese','egg'],['boat','cheese','tomato']]},
      baklava:{name:'Пахлава',stock:'baklava',price:10}
    },
    parts:{lavash:'Лаваш',meat:'Мясо',salad:'Салат',tomato:'Помидоры',sauce:'Соус',boat:'Тесто для пиде',cheese:'Сыр',egg:'Яйцо',kebab:'Кебаб'},
    back:['ayran','grill','meat','plates','oven','baklava'],
    front:['kebab','lavash','salad','tomato','sauce','boat','cheese','egg'],
    days:[['doner','lavash','meat','ayran'],['kebab'],['salad','baklava'],['pide','boat','cheese'],['tomato'],['egg'],['sauce']]
  },
  {
    id:'america',name:'Американская',cafe:'Звёздный дайнер',color:'#4a63d8',
    cookers:{grill:{time:6,burn:11,name:'Гриль'},fryer:{time:6,burn:11,name:'Фритюр'}},
    raw:{patty:'grill',sausage:'grill',fries:'fryer'},
    stock:{lemonade:{size:3,refill:3.6},donut:{size:4,refill:5}},
    plates:'plate',
    dishes:{
      burger:{name:'Бургер',sets:[['bun','patty'],['bun','patty','cheese'],['bun','patty','salad'],['bun','patty','cheese','tomato'],['bun','patty','cheese','salad','tomato']]},
      lemonade:{name:'Лимонад',stock:'lemonade',price:8},
      fries:{name:'Картошка фри',direct:'fries',price:14},
      hotdog:{name:'Хот-дог',sets:[['roll','sausage'],['roll','sausage','ketchup']]},
      donut:{name:'Пончик',stock:'donut',price:10}
    },
    parts:{bun:'Булочка',patty:'Котлета',cheese:'Сыр',salad:'Салат',tomato:'Помидоры',roll:'Булочка для хот-дога',sausage:'Сосиска',ketchup:'Кетчуп',fries:'Картошка'},
    back:['lemonade','grill','plates','fryer','donut'],
    front:['patty','sausage','bun','roll','cheese','salad','tomato','ketchup','fries'],
    days:[['burger','bun','patty','lemonade'],['fries'],['cheese','donut'],['hotdog','roll','sausage'],['salad'],['ketchup'],['tomato']]
  }
]
/** The third to sixth plate and the like are bought between two days. */
export const UPGRADES=[
  {id:'plates',name:'Ещё одна тарелка',note:'Больше блюд сразу',max:2,price:60},
  {id:'slots',name:'Плита больше',note:'Ещё одно место на каждой плите',max:1,price:110},
  {id:'stove',name:'Быстрая плита',note:'Еда готовится быстрее',max:3,price:70},
  {id:'drinks',name:'Быстрые напитки',note:'Напитки и сладости не кончаются',max:2,price:50},
  {id:'comfort',name:'Уютный зал',note:'Гости ждут дольше',max:3,price:80},
  {id:'safe',name:'Умный таймер',note:'Еда дольше не подгорает',max:2,price:50}
]
