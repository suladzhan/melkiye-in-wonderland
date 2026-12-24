// Head indices refer to assets/cast.web.glb. Skin matches each sculpted face.
export const FIGHTERS=[
  {name:'Мухаммад',year:2021,head:0,build:'Kid',skin:0xf6b993,vest:0x12a05a,shorts:0x0c6b40,trim:0xffd23a,gloves:0x14a85c,style:'Быстрые руки'},
  {name:'Осман',year:2017,head:3,build:'Kid',skin:0xe8ac85,vest:0x2a62e8,shorts:0x183b9c,trim:0xe9f1ff,gloves:0x2b66f0,style:'Мастер уклонов'},
  {name:'Арслан',year:2018,head:5,build:'Kid',skin:0xf5b894,vest:0xe8412f,shorts:0x97201f,trim:0xffd98a,gloves:0xea3a2c,style:'Львиный удар'},
  {name:'Абдулла',year:2016,head:4,build:'Kid',skin:0xe5a37d,vest:0x272b3c,shorts:0x171a27,trim:0xffb92e,gloves:0xffab1c,style:'Железный блок'}
]
export const TYPES={boxer:'Боксёр',kicker:'Кикер',brawler:'Панчер',counter:'Контратака'}

// Four opponents per level. The first eight are invented. The last eight are
// well-known athletes under their usual nicknames, drawn as cartoon caricatures.
const foe=(name,nick,type,build,skin,shorts,trim,gloves,power,speed,guard)=>
  ({name,nick,type,build,skin,shorts,trim,gloves,power,speed,guard})
export const RIVALS=[
  [
    foe('Лёва Пончик','Сладкий удар','brawler','Heavy',0xf0b893,0xff7fb0,0xfff1c9,0xff6fa5,3,1,1),
    foe('Гоша Ракета','Три, два, один!','boxer','Lean',0xe8ad86,0xf47b20,0xffffff,0xff8a2a,2,3,1),
    foe('Веня Вихрь','Рыжий ветер','kicker','Lean',0xf3c09d,0x1fa9a0,0xffe66b,0x27b9ae,2,2,2),
    foe('Боря Кефир','Белая полоса','counter','Strong',0xdc9c74,0xf1f4fb,0x3b7bea,0xf5f7ff,2,1,3)
  ],[
    foe('Тимур Молния','Чемпион двора','boxer','Lean',0xd99a70,0xf3c21b,0x20243a,0xffcf2a,3,5,3),
    foe('Макар Молот','Гордость зала','brawler','Strong',0xe9b08b,0x8c1f2d,0xf4f4f4,0xb3202f,5,2,2),
    foe('Руслан Гром','Гроза района','kicker','Strong',0xefb592,0x34508f,0xd9e4ff,0x3f63b8,4,3,3),
    foe('Стас Тень','Попробуй попади','counter','Lean',0xb8754f,0x4a2a7c,0xc9a3ff,0x6b3cc0,3,4,4)
  ],[
    foe('Эрнесто Хуст','Мистер Совершенство','kicker','Strong',0x7c4a33,0xf0862a,0xffffff,0xd9262f,6,7,8),
    foe('Петер Артс','Голландский дровосек','kicker','Strong',0xedb08c,0xc9242e,0xffffff,0xc9242e,8,6,6),
    foe('Жером Ле Баннер','Джеронимо','brawler','Heavy',0xe5a883,0x1c2f7a,0xf5f5f5,0x1f3da8,9,5,5),
    foe('Рэй Сефо','Шугарфут','brawler','Heavy',0xa86c49,0x14161f,0xe8c04a,0xd9262f,8,6,6)
  ],[
    foe('Мухаммед Али','Величайший','counter','Strong',0xa46a47,0xf7f8fc,0x15161d,0xd3202b,8,10,9),
    foe('Майк Тайсон','Железный Майк','brawler','Heavy',0x7a4731,0x14151b,0xf2f2f2,0xd3202b,10,9,8),
    foe('Бадр Хари','Золотой мальчик','kicker','Strong',0xc98a62,0xc21f2c,0x1c8f4d,0xf0bb2d,10,8,7),
    foe('Буакав Банчамек','Белый лотос','kicker','Lean',0xb97c50,0x2a55c4,0xf4c63b,0x2a55c4,9,9,9)
  ]
].map((group,level)=>group.map((f,k)=>({...f,level,look:level*4+k})))
