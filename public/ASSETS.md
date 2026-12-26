# Мелкие в мире чудес

## Графика и модели

| Материал | Источник | Условия |
|---|---|---|
| Пальмы, кактусы, деревья и цветы | [Kenney Nature Kit 2.1](https://kenney.nl/assets/nature-kit) | CC0, nature/License.txt |
| Иконки интерфейса | [Lucide](https://github.com/lucide-icons/lucide) | ISC и MIT, Lucide-LICENSE.txt |
| Шрифт интерфейса и контуры букв логотипа | [Nunito](https://github.com/googlefonts/nunito) | SIL OFL, Nunito-LICENSE.txt |
| Фон главного экрана | Создан для игры с помощью OpenAI ImageGen, капибара убрана в tools/cover.py | Иллюстрация проекта |
| Значок игры | Логотип, собран в tools/logo.py и tools/icons.mjs | Материалы проекта |
| Небо, дальняя застройка, трамплины и дополнительные препятствия | Процедурные модели Three.js в horizon.js и props.js | Материалы проекта |
| Герои, транспорт, препятствия и модули окружения | Созданы скриптами Blender из tools | Исходники cast.blend, hazards.blend и worlds.blend |
| Футболисты, форма, мяч и стадион | Созданы для игры в tools/football.py и football/stadium.js | Модели проекта, значки Lucide |
| Фатима | Модель по описанию, tools/fatima.py и tools/portraits.py | Модель проекта |
| Болиды и объекты гоночных трасс | [Open-Wheel Formula Car](https://tevy.dev/models/formula-car) и [каталог tevy](https://tevy.dev/models.json), версия 1 | CC0 1.0. Текстуры GLB перекодированы для браузера, окраска болидов зависит от пилота |
| Дорожное покрытие и земля | [Asphalt 02](https://polyhaven.com/a/asphalt_02) и [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock), Rob Tuytel | [Poly Haven, CC0](https://polyhaven.com/license) |
| Небо над трассами | [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy), [Kloofendal 43d Clear](https://polyhaven.com/a/kloofendal_43d_clear), [Kloppenheim 06 Pure Sky](https://polyhaven.com/a/kloppenheim_06_puresky) | Poly Haven, CC0. Панорамы уменьшены и сохранены в WebP |
| Геометрия десяти трасс, разметка и ограждения | Созданы в formula/tracks.js и formula/course.js | Материалы проекта |
| Бойцы, соперники, судья, ринг и зал | Созданы для игры в tools/boxers.py, tools/arena.py и boxing/ring.js | Модели проекта. Соперники верхних уровней — мультяшные образы, не портреты. Они не связаны со спортсменами и не одобрены ими |
| Блоки, поле и обложка головоломки | Рисуются в blocks/view.js, обложка создана в tools/blocks_cover.py | Материалы проекта |
| Пейнтбол: пять полей, форма, маски и маркеры | Созданы для игры в tools/paintball.py и tools/paintballers.py, обложка и картинки полей — в tools/paintball_art.mjs | Модели проекта |
| Кафе: пять залов, продукты, блюда, плиты, повар и гости | Созданы для игры в tools/cafe.py, tools/cafe_food.py, tools/cafe_rooms.py и tools/cafe_people.py, обложка и картинки кухонь — в tools/cafe_art.mjs | Модели проекта. Гости вымышленные |
| Лица героев, костюмы и транспорт | Геометрия и цвета вершин по семейным референсам | Исходные изображения и фототекстуры лиц в текущие модели не встроены |
| Дороги и придорожные объекты | Исходная игра Сулеймана Джанхуватова с доработками | Материалы проекта |
| Пять собираемых предметов и их значки | Построены в Three.js в collectibles.js | Материалы проекта |

## Аудио

В папке sfx лежат короткие эффекты в WAV, 24 кГц, моно.

- [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) · CC0 · click_002, pluck_001, drop_002, select_004. Лицензия в sfx/interface-license.txt.
- [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) · CC0 · impactSoft_heavy_000, impactSoft_medium_000. Лицензия в sfx/impact-license.txt.
- Звуки кикбоксинга в sfx/boxing. Удары, блок и падение смешаны из impactPunch_medium_000–002, impactPunch_heavy_000–003, impactSoft_medium_001–002 и impactSoft_heavy_001 того же набора Kenney (CC0) с синтезом. Гонг, свист удара, зал и музыка выхода созданы в tools/boxing_sounds.py.
- Звуки «Блоков», пейнтбола и кафе в sfx/blocks, sfx/paintball и sfx/cafe полностью синтезированы в tools/arcade_sounds.py. Пять мелодий кафе написаны для игры в cafe/audio.js.
- Музыка из Characters поставлялась с исходной игрой. Сведения об авторах и условиях публичного распространения не приложены.
- Звук двигателя в гонке синтезируется в браузере через Web Audio в effects.js.

## Технологии

[Three.js](https://github.com/mrdoob/three.js) и [Meshoptimizer](https://github.com/zeux/meshoptimizer) распространяются по лицензии MIT. Браузерная версия использует WebGL, GLTFLoader, декодер Meshopt и Web Audio.
