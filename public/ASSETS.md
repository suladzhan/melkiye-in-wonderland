# Мелкие в мире чудес

## Графика и модели

| Материал | Источник | Условия |
|---|---|---|
| Пальмы, кактусы, деревья и цветы | [Kenney Nature Kit 2.1](https://kenney.nl/assets/nature-kit) | CC0, nature/License.txt |
| Иконки интерфейса | [Lucide](https://github.com/lucide-icons/lucide) | ISC и MIT, Lucide-LICENSE.txt |
| Шрифт интерфейса и контуры букв логотипа | [Nunito](https://github.com/googlefonts/nunito) | SIL OFL, Nunito-LICENSE.txt |
| Заставка и значок с капибарой | Созданы для игры с помощью OpenAI ImageGen | Иллюстрации проекта |
| Небо, дальняя застройка, трамплины и дополнительные препятствия | Процедурные модели Three.js в horizon.js и props.js | Материалы проекта |
| Герои, транспорт, препятствия и модули окружения | Созданы скриптами Blender из tools | Исходники cast.blend, hazards.blend и worlds.blend |
| Футболисты, форма, мяч и стадион | Созданы для игры в tools/football.py и football/stadium.js | Модели проекта, значки Lucide |
| Бойцы, соперники, судья, ринг и зал | Созданы для игры в tools/boxers.py, tools/arena.py и boxing/ring.js | Модели проекта. Соперники верхних уровней — мультяшные образы, не портреты. Они не связаны со спортсменами и не одобрены ими |
| Лица героев, костюмы и транспорт | Геометрия и цвета вершин по семейным референсам | Исходные изображения и фототекстуры лиц в текущие модели не встроены |
| Дороги и придорожные объекты | Исходная игра Сулеймана Джанхуватова с доработками | Материалы проекта |
| Пять собираемых предметов и их значки | Построены в Three.js в collectibles.js | Материалы проекта |

## Аудио

В папке sfx лежат короткие эффекты в WAV, 24 кГц, моно.

- [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) · CC0 · click_002, pluck_001, drop_002, select_004. Лицензия в sfx/interface-license.txt.
- [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) · CC0 · impactSoft_heavy_000, impactSoft_medium_000. Лицензия в sfx/impact-license.txt.
- Звуки кикбоксинга в sfx/boxing. Удары, блок и падение смешаны из impactPunch_medium_000–002, impactPunch_heavy_000–003, impactSoft_medium_001–002 и impactSoft_heavy_001 того же набора Kenney (CC0) с синтезом. Гонг, свист удара, зал и музыка выхода созданы в tools/boxing_sounds.py.
- Музыка из Characters поставлялась с исходной игрой. Сведения об авторах и условиях публичного распространения не приложены.

## Технологии

[Three.js](https://github.com/mrdoob/three.js) и [Meshoptimizer](https://github.com/zeux/meshoptimizer) распространяются по лицензии MIT. Браузерная версия использует WebGL, GLTFLoader, декодер Meshopt и Web Audio.
