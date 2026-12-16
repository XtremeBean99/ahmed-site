/**
 * The cookbook's contents. Pure data: the /recipes pages render
 * it, and recipes.test.ts checks it against the photos on disk.
 *
 * Photos are made by scripts/recipe-photos.mjs; the first one is the cover. A
 * dish with no sections is a photo page ("not written down yet").
 */
import sizes from './photo-sizes.json'
import { scaleMarked, scaleText } from './scale'
import type { Tin } from './tins'
import { convertText, type UnitSystem } from './units'

export type ChapterId = 'bakes' | 'mains' | 'sweets'

/** `alt` describes the picture; `about` is what the back of the print says. */
export interface Photo { name: string; alt: string; about: string }
/** A method step, with the photo that shows it when there is one. */
export type Step = string | { text: string; photo: string }
export interface IngredientGroup { title?: string; items: string[] }
export interface Section {
  title?: string
  groups: IngredientGroup[]
  /** A photo of the ingredients, shown under the list. */
  photo?: string
  /** An extra or an alternative: its ingredients stay off the shopping list. */
  optional?: true
  /** Empty when the saved recipe only lists ingredients. */
  steps: Step[]
  notes?: string[]
}
export interface Recipe {
  slug: string
  title: string
  chapter: ChapterId
  summary: string
  makes?: string
  /** Total minutes, only where the source states it. */
  minutes?: number
  credit?: { text: string; href?: string }
  photos: Photo[]
  sections: Section[]
  notes?: string[]
  /** Dishes that share most of this one, each with a line saying how. Link both ways. */
  related?: { slug: string; note: string }[]
  swap?: Swap
  /** The tin the recipe was written for, so a visitor can scale to their own. */
  tin?: Tin
}
/** A second way to make a dish: whole ingredient or step lines, replaced. */
export interface Swap {
  id: string
  original: string
  label: string
  note: string
  replace: Record<string, string>
}

const FLOUR_NOTE = "Tipo 00 or any baker's flour is preferred for this dough."

const ALL: Recipe[] = [
  {
    slug: 'chai-cinnamon-rolls',
    title: 'Chai cinnamon rolls',
    chapter: 'bakes',
    summary: 'Soft rolls with tea-infused milk, brown butter and a spiced cream cheese icing. Start the night before.',
    makes: '10 to 12 rolls',
    credit: { text: 'Translated and adapted from a Romanian recipe.' },
    photos: [
      { name: 'baked-no-icing', alt: 'A tray of fifteen baked cinnamon rolls before icing', about: 'Straight out of the oven, before any icing.' },
      { name: 'iced', alt: 'Cinnamon rolls in a glass dish under a thick layer of spiced icing', about: 'Iced while still warm, so the icing settles into the swirls.' },
      { name: 'cinnamon-filling', alt: 'Rolled-out dough covered edge to edge in cinnamon filling', about: 'The filling spread right to the edges, ready to roll up.' },
    ],
    sections: [
      {
        groups: [
          { title: 'Dough', items: ['500 g plain flour', '7 g instant dry yeast', '250 ml lukewarm full cream milk', '60 g caster sugar', '100 g unsalted butter, to brown', '1 large egg and 1 egg yolk', '1 tsp vanilla extract', '1/2 tsp fine salt', '2 black tea bags', '1 star anise'] },
          { title: 'Dough spices', items: ['1/2 tsp ground cinnamon', '1/4 tsp ground cardamom', '1/8 tsp ground ginger', '1/8 tsp ground cloves'] },
          { title: 'Filling', items: ['150 g softened unsalted butter', '130 g brown sugar', '1 tbsp ground cinnamon', '1 tsp vanilla extract', 'A pinch of salt', '150 g sour cream, to pour over before baking'] },
          { title: 'Icing', items: ['300 g block cream cheese', '80 g softened unsalted butter', '70 g icing sugar', 'A small pinch of salt'] },
          { title: 'Icing spices', items: ['1 tsp ground cinnamon', '1/2 tsp ground cardamom', '1/4 tsp ground ginger', '1/8 tsp ground cloves'] },
        ],
        steps: [
          'The night before, put the dough spices and the star anise in the milk. Cover and keep in the fridge overnight. Strain through a fine sieve if you do not want spice sediment in the dough.',
          'The next day, remove the star anise. Heat the milk, add the tea bags and steep for 5 minutes. Remove the tea bags and cool the milk until it is only lukewarm.',
          'Melt the {100 g} butter in a pan on low heat. Cook for a few minutes until golden brown, then cool to room temperature.',
          'In a large bowl, mix the flour, yeast, sugar and salt.',
          'Add the infused milk, egg, egg yolk, vanilla and brown butter.',
          'Knead for about 10 minutes, until the dough is soft and elastic.',
          'Cover and leave to prove for 60 to 90 minutes, until the dough doubles in size.',
          'Roll the dough out on a lightly floured bench into a rectangle of about 40 x 30 cm.',
          { text: 'Mix the filling ingredients, except the sour cream, and spread over the dough.', photo: 'cinnamon-filling' },
          'Roll the dough up tightly from a long side and cut across into {10 to 12 rolls}.',
          'Place the rolls cut side up in a lined baking tin, with a little space between them, and leave to prove for another 30 to 40 minutes, until puffy. Heat the oven to 180°C.',
          'Just before baking, pour the sour cream over the rolls.',
          { text: 'Bake at 180°C for 25 minutes, until lightly golden on top and no longer doughy in the middle. Do not overbake.', photo: 'baked-no-icing' },
          'For the icing, beat the butter with the icing sugar. Add the cream cheese, icing spices and salt, and mix until smooth. Taste and adjust the spices.',
          { text: 'Spread the icing over the hot rolls and dust a little cinnamon on top.', photo: 'iced' },
        ],
      },
    ],
    notes: [
      FLOUR_NOTE,
      'Thickened cream works in place of the sour cream.',
    ],
  },
  {
    slug: 'mango-lemon-tarts',
    title: 'Mango and lemon mini tarts',
    chapter: 'sweets',
    summary: 'Crisp almond shells with mango curd, gel and compote, caramel crunch and a torched lemon meringue. Uses 2 fresh mangoes and 1 can of purée.',
    makes: '12 mini tarts, about 7 cm',
    credit: {
      text: "Based on the components of Louise Lindberg's Mango Mini Tarts. The pastry amounts are hers; the rest is my own adaptation.",
      href: 'https://louiselindbergpastry.com',
    },
    photos: [
      { name: 'finished', alt: 'A finished mango tart with fanned mango slices and a piped border, on a blue plate', about: 'A finished tart: fanned mango and a piped meringue border.' },
      { name: 'mango-on-the-stove', alt: 'Mango mixture in a saucepan with a whisk and a thermometer', about: 'Cooking the mango on low, with a thermometer in and the whisk going.' },
      { name: 'assembly-1', alt: 'Tart shells filled with mango compote, with the curd, gel and meringue ready beside them', about: 'Compote in the shells first, everything else lined up beside them.' },
      { name: 'assembly-2', alt: 'Tart shells filled to the rim with smooth mango curd', about: 'Curd filled to the rim and smoothed flat.' },
      { name: 'assembly-3', alt: 'Tarts topped with fanned slices of fresh mango', about: 'Gel swirled through the top, then slices of fresh mango.' },
    ],
    related: [{ slug: 'cherry-almond-tarts', note: 'The cherry version of these tarts: the same shells and the same order of work, with sour cherry curd, almond crunch and vanilla meringue.' }],
    sections: [
      {
        title: 'Sablée shells',
        groups: [{ items: ['240 g plain flour', '50 g almond meal', '90 g icing sugar', '145 g cold unsalted butter, grated', '47 g whisked egg (about 1 egg)', '1 g sea salt (a large pinch)'] }],
        steps: [
          'Mix the icing sugar, flour, almond meal and salt.',
          'Rub in the butter until it looks like fine sand.',
          'Add the egg. Mix only until a dough forms.',
          'Roll to 3 mm between 2 sheets of baking paper. Chill flat for at least 1 hour; overnight is better.',
          'Cut rounds about 4 cm wider than your rings, so they cover the base and the sides, and line {12} tart rings or a mini tart tin. Trim the edges, prick the bases with a fork and freeze for 20 minutes.',
          'Bake at 160°C fan (175°C conventional) for 15 to 18 minutes, until evenly golden. Cool fully.',
        ],
        notes: ['No almond meal? Use {40 g} extra plain flour and {10 g} cornflour.', 'Unfilled shells keep 2 days in an airtight container. Leftover dough freezes for 3 months.'],
      },
      {
        title: 'Mango curd',
        groups: [{ items: ['200 g canned mango purée', '60 g caster sugar (40 g if your purée is sweetened)', '2 large eggs', '2 egg yolks', '20 g lemon juice', '70 g cold unsalted butter, cubed'] }],
        steps: [
          'Whisk the purée, sugar, eggs, yolks and lemon juice in a saucepan.',
          { text: 'Cook on low heat, whisking all the time, until it thickens and reaches 82°C, about 6 to 8 minutes. Do not boil.', photo: 'mango-on-the-stove' },
          'Strain, then cool to 40°C.',
          'Blend in the butter with a stick blender until glossy.',
          'Cover with cling film touching the surface and chill for 2 hours.',
        ],
      },
      {
        title: 'Broken mango gel',
        groups: [{ items: ['150 g canned mango purée', '20 g caster sugar', '1.5 g agar-agar powder'] }],
        steps: [
          'Mix the sugar with the agar.',
          'Whisk into the cold purée in a small saucepan. Bring to the boil, whisking, and boil for 1 minute.',
          'Pour into a shallow dish and chill for 30 minutes, until firm.',
          'Cut into pieces. Pulse a few times only with a stick blender, so it stays slightly broken and shiny. Put into a piping bag.',
        ],
        notes: [
          'With gelatine: sprinkle {3 g (1 tsp)} powdered gelatine over {15 g} cold water and leave 5 minutes. Warm the purée and sugar until steaming, not boiling. Stir in the gelatine off the heat, chill 2 to 3 hours, and pulse very briefly.',
          'With neither: whisk {8 g} cornflour into the cold purée and sugar, boil 1 minute while stirring, then chill. It makes a glossy sauce, so skip the blending.',
        ],
      },
      {
        title: 'Mango compote',
        groups: [{ items: ['1 fresh mango, finely diced', '15 g caster sugar', '10 g lemon juice'] }],
        steps: ['Cook everything on medium heat for 5 to 8 minutes, until soft and jammy but with some texture.', 'Cool fully.'],
      },
      {
        title: 'Lemon caramel crunch',
        groups: [{ items: ['60 g caster sugar', '1 tsp lemon zest', '1 pinch flaky sea salt'] }],
        steps: ['Melt the sugar in a dry pan over medium heat. Swirl the pan rather than stirring, until it is an even amber caramel.', 'Pour onto baking paper and sprinkle with the zest and salt.', 'When cold and hard, crush into small pieces. Store airtight.'],
      },
      {
        title: 'Lemon meringue',
        groups: [{ items: ['60 g egg whites', '100 g caster sugar', '1 tsp lemon zest'] }],
        steps: [
          'Whisk the whites and sugar in a heatproof bowl over simmering water until the sugar dissolves and it reaches 70°C.',
          'Whip on high until thick, glossy and cool, about 6 minutes.',
          'Fold in the lemon zest and put into a piping bag.',
        ],
      },
      {
        title: 'Assembly',
        groups: [{ items: ['1 fresh mango, in small cubes or ribbons'] }],
        steps: [
          { text: 'Put 1 teaspoon of compote in each shell.', photo: 'assembly-1' },
          { text: 'Pipe curd to the rim and smooth the top.', photo: 'assembly-2' },
          'Pipe small dots of mango gel over the curd.',
          { text: 'Add the fresh mango.', photo: 'assembly-3' },
          'Pipe or spoon meringue on one side and torch it lightly.',
          'Add the caramel crunch just before serving.',
        ],
      },
    ],
    notes: [
      'Day 1: dough, curd, gel and caramel crunch. Day 2: bake the shells, then make the compote and meringue and assemble.',
      'Eat them the day you assemble. The shells soften after a few hours.',
    ],
  },
  {
    slug: 'cherry-almond-tarts',
    title: 'Cherry and almond mini tarts',
    chapter: 'sweets',
    summary: 'Crisp almond shells with sour cherry curd, gel and fresh cherry compote, toasted almond crunch and vanilla meringue. Uses 1 jar of Morello cherries and about 400 g of fresh ones.',
    makes: '12 mini tarts, about 7 cm',
    credit: {
      text: "Adapted from my mango and lemon mini tarts, which are based on the components of Louise Lindberg's Mango Mini Tarts.",
      href: 'https://louiselindbergpastry.com',
    },
    related: [{ slug: 'mango-lemon-tarts', note: 'The mango version of these tarts, and the one they are adapted from: the same shells and the same order of work, with mango curd, lemon caramel crunch and lemon meringue.' }],
    photos: [
      { name: 'finished', alt: 'A deep cherry tart with a piped white lattice, a whole cherry and a shard of almond caramel', about: 'A finished tart: piped lattice, a whole cherry and a shard of almond crunch.' },
      { name: 'on-a-plate', alt: 'Four cherry tarts with piped lattices, whole cherries and almond caramel on a white plate', about: 'Four of them, ready to serve.' },
      { name: 'morello-cherries', alt: 'A hand holding a 680 g jar of pitted Morello cherries', about: 'The jar of sour cherries. Keep the juice: it makes the gel.' },
      { name: 'lined-tin', alt: 'Raw almond pastry lining a small round tin, pricked all over with a fork', about: 'Pastry pressed into a small round tin and pricked all over.' },
      { name: 'cherries-in-the-pan', alt: 'Pitted and quartered fresh cherries in a steel saucepan', about: 'Fresh cherries, pitted and cut up, before the heat goes on.' },
      { name: 'almonds', alt: 'Whole almonds in a green stone mortar', about: 'Whole almonds in the mortar, about to be crushed.' },
      { name: 'almond-crunch', alt: 'Crushed almonds set in amber caramel on baking paper', about: 'Almonds in amber caramel, left to set on baking paper.' },
      { name: 'ready-to-assemble', alt: 'Six baked tart shells on a bright tray beside cherry compote, curd, gel and almond crunch', about: 'Every part ready: shells, compote, curd, gel and crunch.' },
    ],
    sections: [
      {
        title: 'Sour cherry purée',
        photo: 'morello-cherries',
        groups: [{ items: ['1 jar pitted sour (Morello) cherries in syrup or juice, about 680 g (350 g drained)'] }],
        steps: [
          'Make this first. Drain the cherries over a bowl and keep the juice: you need {180 g} of it, {30 g} for this purée and {150 g} for the gel.',
          'Blend the drained cherries with {30 g} of the juice until smooth.',
          'Push through a fine sieve with the back of a spoon and throw away the skins. Weigh out {200 g} of purée for the curd.',
        ],
        notes: ['No sour cherries? Thaw {500 g} of frozen pitted dark cherries and use them with their juice. Add {10 g} extra lemon juice to the curd. If they give less than {150 g} of juice for the gel, top it up with water.'],
      },
      {
        title: 'Sablée shells',
        groups: [{ items: ['240 g plain flour', '50 g almond meal', '90 g icing sugar', '145 g cold unsalted butter, grated', '47 g whisked egg (about 1 egg)', '1 g sea salt (a large pinch)', '1/4 tsp almond extract (optional)'] }],
        steps: [
          'Mix the icing sugar, flour, almond meal and salt.',
          'Rub in the butter with your fingertips until it looks like fine sand.',
          'Add the egg and almond extract. Mix only until a dough forms.',
          'Roll to 3 mm between 2 sheets of baking paper. Chill flat for at least 1 hour; overnight is better.',
          { text: 'Cut rounds about 4 cm wider than your rings, so they cover the base and the sides, and line {12} tart rings or a mini tart tin. Trim the edges, prick the bases with a fork and freeze for 20 minutes.', photo: 'lined-tin' },
          'Bake at 160°C fan (175°C conventional) for 15 to 18 minutes, until evenly golden. Cool fully before filling.',
        ],
        notes: ['No almond meal? Use {40 g} extra plain flour and {10 g} cornflour.', 'This is the same pastry as the mango tarts. Unfilled shells keep 2 days in an airtight container, and leftover dough freezes for 3 months.'],
      },
      {
        title: 'Sour cherry curd',
        groups: [{ items: ['200 g sour cherry purée, made above', '70 g caster sugar', '2 large eggs', '2 egg yolks', '10 g lemon juice', '70 g cold unsalted butter, cubed'] }],
        steps: [
          'Whisk the purée, sugar, eggs, yolks and lemon juice in a saucepan.',
          'Cook on low heat, whisking all the time, until it coats the back of a spoon and reaches 82°C, about 6 to 8 minutes. Do not boil, or the eggs will scramble.',
          'Strain into a tall jug, then cool to 40°C, just warm to the touch.',
          'Blend in the butter with a stick blender until glossy.',
          'Cover with cling film touching the surface and chill for 2 hours.',
        ],
        notes: ['The curd comes out a deep pink, not red. For a stronger colour, add a drop of red gel food colouring.'],
      },
      {
        title: 'Broken cherry gel',
        groups: [{ items: ['150 g sour cherry juice, saved above', '15 g caster sugar', '1.5 g agar-agar powder'] }],
        steps: [
          'Mix the sugar with the agar, so the agar does not clump.',
          'Whisk into the cold juice in a small saucepan. Bring to the boil, whisking, and boil for 1 minute.',
          'Pour into a shallow dish and chill for 30 minutes, until firm.',
          'Cut into pieces. Pulse a few times only with a stick blender, so it stays slightly broken and shiny. Put into a piping bag.',
        ],
        notes: [
          'With gelatine: sprinkle {3 g (1 tsp)} powdered gelatine over {15 g} cold water and leave 5 minutes. Warm the juice and sugar until steaming, not boiling. Stir in the gelatine off the heat, chill 2 to 3 hours, and pulse very briefly.',
          'With neither: whisk {8 g} cornflour into the cold juice and sugar, boil 1 minute while stirring, then chill. Skip the blending.',
        ],
      },
      {
        title: 'Fresh cherry compote',
        groups: [{ items: ['200 g fresh sweet cherries, pitted and quartered', '15 g caster sugar', '10 g lemon juice'] }],
        steps: [
          { text: 'Cook everything in a small saucepan on medium heat for 5 to 8 minutes, stirring now and then, until jammy but with some texture.', photo: 'cherries-in-the-pan' },
          'Cool fully, so it does not soften the shells.',
        ],
        notes: ['Choose firm, glossy, dark red cherries with green stems. The weights here and in the assembly are without stones, so buy about {400 g} in all.'],
      },
      {
        title: 'Toasted almond crunch',
        groups: [{ items: ['60 g caster sugar', '25 g flaked almonds', '1 pinch flaky sea salt'] }],
        steps: [
          { text: 'Toast the almonds in a dry pan over medium heat for 2 to 3 minutes, shaking often, until golden. Tip them onto a plate.', photo: 'almonds' },
          'Melt the sugar in the same dry pan over medium heat. Swirl the pan rather than stirring, until it is an even amber caramel.',
          { text: 'Take it off the heat and stir in the almonds straight away. Pour onto baking paper and sprinkle with the salt. Careful, it is very hot.', photo: 'almond-crunch' },
          'When cold and hard, crush into small pieces. Store airtight.',
        ],
        notes: ['The ones in the photos use whole almonds, roughly crushed in a mortar, with the caramel broken into big shards instead of small pieces.'],
      },
      {
        title: 'Vanilla meringue',
        groups: [{ items: ['60 g egg whites', '100 g caster sugar', '1/2 tsp vanilla extract'] }],
        steps: [
          'Whisk the whites and sugar in a heatproof bowl over simmering water, without the bowl touching the water, until the sugar dissolves and it reaches 70°C.',
          'Take off the heat and whip on high until thick, glossy and cool, about 6 minutes.',
          'Fold in the vanilla and put into a piping bag.',
        ],
      },
      {
        title: 'Assembly',
        groups: [{ items: ['150 g fresh sweet cherries, halved and pitted (keep 12 whole with stems for the top, if you like)'] }],
        steps: [
          { text: 'Put 1 teaspoon of compote in each cooled shell.', photo: 'ready-to-assemble' },
          'Pipe curd to the rim and smooth the top.',
          'Pipe small dots of cherry gel over the curd.',
          'Add the halved cherries.',
          { text: 'Pipe meringue on one side and torch it lightly, then top with a whole cherry.', photo: 'finished' },
          'Add the almond crunch just before serving, because it softens as it sits.',
        ],
        notes: ['For the look in the photos, spread compote and gel over the top and pipe the white lines across it as a lattice.'],
      },
    ],
    notes: [
      'Day 1: dough, purée, curd, gel and almond crunch. Day 2: bake the shells, then make the compote and meringue and assemble.',
      'Eat them the day you assemble. The shells soften after a few hours.',
    ],
  },
  {
    slug: 'chilli-con-carne',
    title: 'Chilli con carne',
    chapter: 'mains',
    summary: 'A saucy beef chilli with a homemade spice mix. Quick enough for a weeknight, better after a slow simmer.',
    makes: '5 to 6 serves',
    minutes: 40,
    credit: { text: "Adapted from Nagi Maehashi's recipe at RecipeTin Eats.", href: 'https://www.recipetineats.com/chilli-con-carne/' },
    photos: [
      { name: 'ingredients', alt: 'Chilli ingredients laid out in bowls: spices, onion, garlic, bay leaves, coriander and tins', about: 'Everything chopped and measured before the heat goes on.' },
      { name: 'with-mash', alt: 'A plate of chilli con carne with mashed potato and a green salad', about: 'Served with mash and a green salad.' },
    ],
    swap: {
      id: 'chipotle',
      original: 'Classic',
      label: 'Smoky chipotle',
      note: 'Smokier and spicier: a jar of chipotle peppers in adobo goes in where the cayenne was. Use half the jar if you want it milder.',
      replace: {
        '1 to 2 tsp cayenne pepper, to taste': '1 jar chipotle peppers in adobo sauce, chopped, sauce and all',
        'Stir in the spice mix and keep going until no pink is left.': 'Stir in the spice mix and the chopped chipotles with their adobo sauce, and keep going until no pink is left.',
      },
    },
    sections: [
      {
        groups: [
          { title: 'Chilli', items: ['1 tbsp olive oil', '3 garlic cloves, minced', '1 brown onion, diced', '1 red capsicum, diced', '500 g beef mince', '3 tbsp tomato paste', '800 g tinned crushed tomato', '420 g tinned kidney beans, drained', '2 beef stock cubes, crumbled', '1 1/2 tsp caster sugar', '125 to 375 ml (1/2 to 1 1/2 cups) water'] },
          { title: 'Spice mix', items: ['1 to 2 tsp cayenne pepper, to taste', '4 tsp sweet paprika', '5 tsp ground cumin', '2 tsp garlic powder', '2 tsp onion powder', '2 tsp dried oregano', '1 1/2 tsp fine salt'] },
          { title: 'To serve', items: ['Steamed basmati rice, corn chips or tortillas', 'Sour cream, grated cheddar and fresh coriander'] },
        ],
        steps: [
          { text: 'Heat the oil in a large pan over medium high. Soften the garlic and onion for a minute, then add the capsicum for 2 more.', photo: 'ingredients' },
          'Turn the heat up, add the mince and break it up until it is mostly browned.',
          'Stir in the spice mix and keep going until no pink is left.',
          'Add the tomato paste, crushed tomato, beans, stock cubes and sugar, with {125 ml (1/2 cup)} of water for a quick cook or {375 ml (1 1/2 cups)} for a slow one. Bring to a simmer.',
          'Quick: bubble gently with the lid off for 20 to 40 minutes. Slow: cover and cook on low for 1 1/2 to 2 hours.',
          { text: 'Taste for salt and serve.', photo: 'with-mash' },
        ],
      },
    ],
  },
  {
    slug: 'afghan-chicken-curry',
    title: 'Creamy Afghan chicken',
    chapter: 'mains',
    summary: 'Yoghurt-marinated chicken thighs finished in a mild, creamy gravy with a little mozzarella.',
    credit: { text: 'Adapted from a recipe I saved on Instagram.' },
    photos: [{ name: 'in-the-pan', alt: 'Creamy Afghan chicken curry simmering in a cast iron pan', about: 'The gravy at the end, with the chicken back in the pan.' }],
    sections: [
      {
        groups: [
          { title: 'Marinade', items: ['300 g boneless chicken thighs', '125 g (1/2 cup) plain full-fat yoghurt', '1 tbsp crushed ginger and garlic', '1/2 tsp fine salt', '1/4 tsp black pepper', '1/2 tsp chilli flakes', '1/4 tsp ground cumin', '1/4 tsp ground coriander', '1 tbsp lemon juice', 'Chopped fresh coriander'] },
          { title: 'Gravy', items: ['1/2 tbsp unsalted butter, for the chicken', '1 tbsp neutral oil, such as canola', '1 small brown onion, finely chopped', '1 tbsp chopped garlic', '1 tsp plain flour', '125 ml (1/2 cup) full cream milk', '1/4 tsp black pepper', '1/4 tsp chilli flakes', 'Salt to taste', '3 to 4 tbsp grated mozzarella'] },
        ],
        steps: [
          'Mix the marinade through the chicken and leave for 20 to 30 minutes.',
          'Melt the butter over medium heat and cook the chicken for 7 to 8 minutes, until the marinade dries out a little. Set the chicken aside.',
          'In the same pan, fry the onion in the oil over medium heat for 5 to 6 minutes, until golden. Add the garlic for 1 more.',
          'Stir in the flour for a minute, then pour in the milk and let it thicken slightly.',
          { text: 'Add the pepper, chilli flakes, salt and cheese, stir until the cheese melts, and return the chicken to the pan.', photo: 'in-the-pan' },
          'Simmer gently for about 5 minutes, until the sauce is creamy and the chicken has no pink in the middle. Finish with chopped coriander.',
        ],
      },
    ],
  },
  {
    slug: 'chicken-chukani',
    title: 'Chicken chukani',
    chapter: 'mains',
    summary: 'Spiced chicken and yoghurt over rice, inspired by the Nepali potato dish aloo chukani.',
    credit: { text: 'The ingredients are from @chefjjskitchen on Instagram, who credits @aathirasethumadhavan. The method is my own.' },
    photos: [],
    sections: [
      {
        groups: [{ items: ['1 kg chicken breast, boneless and skinless', '500 g plain full-fat yoghurt', '5 tbsp ghee', 'Red onion, finely sliced', 'A handful of fresh coriander', '5 fresh chillies, chopped', '370 g (2 cups) basmati rice', 'Salt and black pepper', '1 tsp ground turmeric', '1 tsp ground coriander', '1 tsp chilli powder', '1 tsp ground cumin', '1 tsp ginger garlic paste'] }],
        steps: [
          'Cut the chicken into bite-sized pieces. Mix with the ginger garlic paste, ground coriander, cumin, salt, pepper and half the turmeric and chilli powder. Leave for 15 minutes.',
          'Cook the rice and keep it warm.',
          'Fry the chicken in {2 tbsp} of the ghee over medium high heat for 8 to 10 minutes, until browned and cooked through. Let it cool for 5 minutes.',
          'Whisk the yoghurt with a pinch of salt until completely smooth, so it does not split. Stir in the finely sliced onion and most of the coriander and chopped chillies.',
          'Heat the rest of the ghee until it shimmers. Take it off the heat, stir in the remaining turmeric and chilli powder, and pour it straight over the yoghurt.',
          'Fold in the chicken and serve over the rice with the rest of the coriander and chilli.',
        ],
      },
    ],
  },
  {
    slug: 'pizza',
    title: 'Pizza',
    chapter: 'bakes',
    summary: 'A wet, stretchy dough that works in a round pan or a tray.',
    photos: [
      { name: 'finished', alt: 'A slice of pizza lifted from the pan with long strings of cheese', about: 'The cheese pull.' },
      { name: 'rising-dough', alt: 'Pizza dough risen to a smooth dome in a steel bowl', about: 'Doubled and smooth, ready to stretch.' },
      { name: 'tray-pizza', alt: 'A long tray pizza topped with onion rings, capsicum, bocconcini and basil', about: 'The tray version, topped and ready for the oven.' },
      { name: 'mozzarella', alt: 'A tray pizza cut into squares, with tomato sauce and pools of mozzarella', about: 'Just sauce and mozzarella, cut into squares.' },
    ],
    makes: '2 round pizzas or 1 large tray',
    credit: { text: "My own dough amounts, with the method adapted from Sally's Baking Addiction.", href: 'https://sallysbakingaddiction.com/homemade-pizza-crust-recipe/' },
    sections: [
      {
        title: 'Dough',
        groups: [{ items: ['450 g bread flour or tipo 00 flour', '350 g water, warm', '10 g instant dry yeast', '10 g fine salt'] }],
        steps: [
          'Stir the yeast into the water and leave for 5 minutes.',
          'Mix in the flour, then the salt, to make a wet, sticky dough.',
          'Knead for 5 to 8 minutes with wet or oiled hands, until smooth and stretchy. Do not add much more flour.',
          { text: 'Cover in an oiled bowl and leave for 60 to 90 minutes, until doubled.', photo: 'rising-dough' },
        ],
      },
      {
        title: 'Easy tomato sauce',
        optional: true,
        groups: [{ items: ['400 g tinned diced tomatoes', '1 tsp dried oregano', '1/2 tsp fine salt', '1/2 tsp onion powder', '1/2 tsp garlic powder', '1 tbsp olive oil (optional)'] }],
        steps: [
          'Blend everything until smooth.',
          'Use it as it is: it cooks on the pizza.',
        ],
      },
      {
        title: 'Slow-cooked tomato sauce',
        optional: true,
        groups: [{ items: ['2 tbsp olive oil', '1 brown onion, finely diced', '2 garlic cloves, minced', '1 tbsp tomato paste', '800 g tinned diced tomatoes', '1 tsp dried oregano', '1 tsp dried basil', '1 tsp caster sugar', '1 tsp fine salt', 'Black pepper', 'A few fresh basil leaves (optional)'] }],
        steps: [
          'Cook the onion in the oil over low heat for 10 to 15 minutes, stirring now and then, until soft, golden and sweet.',
          'Add the garlic and tomato paste and cook for 2 minutes.',
          'Add the tomatoes, dried herbs, sugar, salt and pepper, and bring to a gentle simmer.',
          'Cook on low with the lid off for 45 minutes to 1 1/2 hours, stirring now and then, until thick and dark.',
          'Stir in the basil. Blend it for a smooth sauce or leave it chunky, and cool before spreading.',
        ],
        notes: ['Keeps 4 days in the fridge or 3 months in the freezer.'],
      },
      {
        title: 'Topping and baking',
        groups: [{ items: ['200 g pizza sauce (either one above) or passata','250 g mozzarella, plus bocconcini if you like', 'Salami, sliced', '1/2 green capsicum, sliced', '1/2 brown onion, in rings', 'Fresh basil leaves', 'Olive oil'] }],
        steps: [
          'Heat the oven as hot as it goes, about 240 to 250°C, for at least 20 minutes.',
          'Oil two round pans or one large tray, and cut the dough in half if you are using two. Stretch it to fit with oiled fingers, leaving the edge thicker. If it springs back, rest it for 10 minutes.',
          { text: 'Spread on the sauce, leaving a border, then add the cheese and toppings.', photo: 'tray-pizza' },
          'Bake for 13 to 15 minutes, until the crust is golden and the cheese is bubbling.',
          'Finish with fresh basil and a little oil.',
        ],
      },
    ],
    notes: [
      'There are many possible topping options, so use what you like: mushrooms and olives, chicken and red onion, spinach and feta, or just mozzarella and basil.',
      FLOUR_NOTE,
    ],
  },
  {
    slug: 'protein-pancakes',
    title: 'Cottage cheese pancakes',
    chapter: 'sweets',
    summary: 'High-protein pancakes from a blended batter. Even better reheated in a pan the next day.',
    credit: { text: 'Adapted from a recipe I saved on Instagram.' },
    photos: [
      { name: 'with-peach-slices', alt: 'Thick golden pancakes topped with slices of cooked peach', about: 'Golden pancakes with cooked peach slices on top.' },
      { name: 'serving-suggestion', alt: 'A stack of pancakes topped with berries, small flowers and icing sugar', about: 'A serving suggestion: berries, icing sugar and a few edible flowers.' },
      { name: 'in-the-pan', alt: 'A browned banana pancake on a blue and white plate, with another cooking behind', about: 'With banana: one on the plate, the next one already in the pan.' },
      { name: 'carefully-opened-banana', alt: 'A banana with a window of skin peeled back and a spoon in it', about: 'A very carefully opened banana. Not the recommended method.' },
    ],
    sections: [
      {
        groups: [{ items: ['450 g (16 oz) cottage cheese', '4 large eggs', '1 tsp vanilla extract', '2 tsp honey', '155 g (1 1/4 cups) plain flour', '1 tbsp baking powder', 'Unsalted butter, for the pan'] }],
        steps: [
          'Blend the cottage cheese until smooth.',
          'Add the eggs, vanilla and honey and blend again.',
          'Mix the flour and baking powder in a bowl, then stir in the wet mixture until there is no dry flour. It makes a thick batter.',
          'Melt a little butter in a non-stick pan over medium-low heat. Spoon in about 3 tablespoons of batter for each pancake, with space between them.',
          'Cook for 2 to 3 minutes, until bubbles come through and the edges look set. Flip and cook for 1 to 2 minutes more, until golden and cooked through.',
        ],
      },
      {
        title: 'Optional: caramelised banana',
        optional: true,
        groups: [{ items: ['2 ripe bananas, sliced'] }],
        steps: [
          'Cook over medium-low heat and press banana slices into the top of each pancake while the batter is still wet.',
          { text: 'When bubbles come through, flip and cook until the banana is deep brown and caramelised.', photo: 'in-the-pan' },
        ],
      },
    ],
  },
  {
    slug: 'frozen-mango-yoghurt',
    title: 'Frozen mango yoghurt',
    chapter: 'sweets',
    summary: 'A protein frozen yoghurt made in a Ninja Creami.',
    makes: '1 Creami tub',
    photos: [],
    sections: [
      {
        groups: [{ items: ['Frozen mango, warmed and mashed, to half fill the tub', 'Protein Greek yoghurt, to fill the other half', '1 tbsp sweetener', '1 tbsp lemon juice'] }],
        steps: [
          'Combine everything in the Creami tub until evenly mixed. Stay under the max fill line and smooth the top flat.',
          'Put the lid on and freeze level for 24 hours, until solid all the way through.',
          'Take off the lid and spin in the Creami on the frozen yoghurt or lite ice cream setting.',
          'If it comes out crumbly, add a spoonful of yoghurt and use the re-spin button.',
        ],
      },
    ],
  },
  {
    slug: 'coffee-dessert',
    title: 'Easy coffee dessert',
    chapter: 'sweets',
    summary: 'A simple set dessert of milk, coffee and cornflour, with cocoa on top if you like.',
    credit: { text: 'The ingredients are from @elchefkent on Instagram. The method is my own.' },
    photos: [],
    sections: [{ groups: [{ items: ['800 ml full cream milk', '100 g caster sugar', '100 g cornflour', '200 ml strong black coffee', 'Unsweetened cocoa powder (optional)'] }], steps: [
          'Whisk the cornflour and sugar into about {200 ml} of the cold milk until there are no lumps.',
          'Pour into a saucepan with the rest of the milk and the coffee.',
          'Cook over medium heat, whisking all the time, until it thickens and bubbles. Keep going for 1 to 2 minutes to cook out the cornflour.',
          'Pour into a lined or lightly oiled dish, about 20 cm square, or into glasses. Press cling film onto the surface so it does not form a skin.',
          'Cool, then chill for at least 3 hours, until set.',
          'Turn out or cut into squares and dust with cocoa.',
        ], notes: ['Mix the cornflour into cold milk first, so it dissolves without lumps.'] }],
  },
  {
    slug: 'protein-cheesecake',
    tin: { shape: 'round', across: 20 },
    title: 'No-bake protein cheesecake',
    chapter: 'sweets',
    summary: 'A crushed Biscoff base under a cream cheese, yoghurt and protein powder filling. No oven needed.',
    makes: '8 slices',
    photos: [],
    sections: [
      {
        groups: [
          { title: 'Base', items: ['200 g Biscoff biscuits'] },
          { title: 'Filling', items: ['250 g block cream cheese, softened', '400 g plain Greek yoghurt', '100 g protein powder (vanilla works well)', '30 to 50 g caster sugar, to taste', '7 g (1 1/2 tsp) vanilla extract','1 tbsp lemon juice', 'A pinch of salt'] },
        ],
        steps: [
          'Line the base of an 18 to 20 cm springform tin with baking paper.',
          'Crush the biscuits to fine crumbs and press them firmly into the tin. Chill while you make the filling.',
          'Beat the cream cheese and sugar until completely smooth.',
          'Beat in the yoghurt, vanilla, lemon juice and salt.',
          'Add the protein powder a little at a time, mixing on low until there are no lumps.',
          'Taste, adjust the sugar and lemon, then spread over the base and smooth the top.',
          'Cover and chill for at least 6 hours, overnight is best, before releasing from the tin.',
        ],
        notes: ['There is no gelatine, so it is a soft set. For neater slices, give it 30 to 60 minutes in the freezer before cutting.'],
      },
    ],
  },

  {
    slug: 'banana-bread',
    tin: { shape: 'rect', width: 13, length: 26 },
    title: 'Banana bread',
    chapter: 'bakes',
    summary: 'A dark, moist loaf with brown butter, brown sugar, maple syrup and cinnamon.',
    makes: '1 loaf, 8 serves',
    minutes: 75,
    credit: { text: "Adapted from The Australian Women's Weekly.", href: 'https://www.womensweeklyfood.com.au/recipe/baking/banana-bread-recipe-10338/' },
    photos: [
      { name: 'sliced', alt: 'A dark banana bread, sliced on a wooden board by the window', about: 'Dark, moist slices. The brown sugar and maple syrup give the colour.' },
      { name: 'ingredients', alt: 'Banana bread ingredients: two bananas, eggs, butter, brown sugar, flour and vanilla', about: 'Everything out before starting. The darker the banana, the better.' },
    ],
    sections: [
      {
        groups: [{ items: ['125 g unsalted butter, to brown', '220 g (1 cup, packed) brown sugar', '1 tsp vanilla extract', '2 large eggs', '400 g (1 1/2 cups) mashed ripe banana', '60 ml maple syrup', '250 g (1 2/3 cups) plain flour', '1 tsp baking powder', '1 tsp bicarbonate of soda', '1 tsp ground cinnamon', '1/4 tsp sea salt flakes', '60 g (1/2 cup) roasted walnuts, coarsely chopped (optional)'] }],
        steps: [
          'Melt the butter in a pan over low heat and keep cooking until it turns golden brown and smells nutty. Pour into a large bowl and leave until no longer hot.',
          'Heat the oven to 160°C. Grease a 13 x 26 cm loaf tin and line it with baking paper.',
          'Whisk the brown butter, sugar and vanilla until smooth and glossy.',
          { text: 'Beat in the eggs one at a time, then the banana and maple syrup.', photo: 'ingredients' },
          'Sift in the flour, baking powder, bicarb, cinnamon and salt. Add the walnuts and stir until just combined.',
          'Scrape into the tin and smooth the top.',
          'Bake for about 1 hour, until a skewer comes out clean.',
          'Rest in the tin for 10 minutes, then cool on a rack.',
        ],
      },
    ],
  },
  {
    slug: 'sandwich-bread',
    tin: { shape: 'rect', width: 23, length: 13 },
    title: 'Sandwich loaf',
    chapter: 'bakes',
    summary: 'A soft part-wholemeal loaf, shaped as two pieces so it bakes with a double dome.',
    makes: '1 loaf',
    credit: { text: "Adapted from Sally's Baking Addiction.", href: 'https://sallysbakingaddiction.com/sandwich-bread/' },
    photos: [
      { name: 'sliced', alt: 'A golden sandwich loaf cut into thick slices', about: 'Cooled before slicing, so the slices stay clean.' },
      { name: 'in-tin', alt: 'Two domes of bread just baked in a loaf tin', about: 'Two balls of dough bake into a double dome.' },
    ],
    sections: [
      {
        groups: [{ items: ['240 ml warm water, plus a splash if the dough is dry', '60 ml warm full cream milk', '7 g instant dry yeast', '25 g caster sugar', '56 g unsalted butter, softened', '1 1/2 tsp fine salt', '220 g bread flour', '200 g wholemeal flour'] }],
        steps: [
          'Whisk the water, milk, yeast and sugar, and leave for 5 minutes.',
          'Add the butter, salt and flours and mix until a dough forms.',
          'Knead for 8 to 10 minutes, until smooth and slightly tacky.',
          'Cover in an oiled bowl and leave until doubled, 1 to 2 hours.',
          'Knock back, divide in two and shape each half into a tight ball. Sit them side by side in a greased 23 x 13 cm loaf tin.',
          'Cover and rise for about 1 hour, until the dough sits 2 to 3 cm above the rim. Heat the oven to 175°C.',
          { text: 'Bake on a lower shelf at 175°C for 32 to 36 minutes. It should sound hollow when tapped, or read 90 to 93°C in the middle. Cover with foil if it browns early.', photo: 'in-tin' },
          'Cool before slicing.',
        ],
      },
    ],
    notes: [
      FLOUR_NOTE,
      'For a white loaf, use {420 g} bread flour and leave out the wholemeal.',
    ],
  },
  {
    slug: 'focaccia',
    title: 'Focaccia',
    chapter: 'bakes',
    summary: 'A thick tray focaccia with cherry tomatoes, rosemary and basil.',
    makes: '1 large tray',
    credit: { text: 'Adapted from The View from Great Island.', href: 'https://theviewfromgreatisland.com/summer-tomato-focaccia/' },
    photos: [{ name: 'before-baking', alt: 'Focaccia dough in a tray, dotted with cherry tomatoes and herbs, before baking', about: 'Tomatoes and herbs pushed in, ready for the oven.' }],
    sections: [
      {
        groups: [
          { title: 'Dough', items: ['500 g bread flour', '7 g instant dry yeast', '2 tsp fine salt', '480 ml warm water', '2 tbsp olive oil, plus plenty for the tray and top'] },
          { title: 'Topping', items: ['250 g cherry tomatoes, halved', '2 to 3 tbsp fresh rosemary leaves', 'A small handful of fresh basil', 'Flaky salt and black pepper'] },
        ],
        steps: [
          'Mix the flour, yeast and salt. Stir in the water and {2 tbsp} of oil to make a wet, sticky dough.',
          'Cover and leave somewhere warm for about 1 hour, until puffy.',
          'Oil a deep baking tray well, about 33 x 23 cm. Tip in the dough and stretch it to the edges with oiled fingers. If it springs back, rest it for 10 minutes and try again.',
          'Cover and rest for 20 to 30 minutes while the oven heats to 220°C.',
          'Drizzle with oil and press dimples all over with your fingertips.',
          { text: 'Push in the tomatoes, cut side up. Coat the herbs in a little oil so they do not burn, scatter them over, and season.', photo: 'before-baking' },
          'Bake for 35 to 40 minutes, until golden and crisp at the edges. Cool on a rack.',
        ],
      },
    ],
    notes: [FLOUR_NOTE],
  },
  {
    slug: 'hot-cross-buns',
    title: 'Hot cross buns',
    chapter: 'bakes',
    summary: 'Spiced fruit buns with flour-paste crosses and a sticky apricot glaze.',
    makes: '14 to 16 buns',
    credit: { text: "Adapted from Sally's Baking Addiction, with a jam glaze in place of the icing.", href: 'https://sallysbakingaddiction.com/hot-cross-buns/' },
    photos: [{ name: 'finished', alt: 'Six glossy hot cross buns on baking paper', about: 'Brushed with the apricot glaze while still hot.' }],
    sections: [
      {
        groups: [
          { title: 'Buns', items: ['180 ml warm full cream milk', '7 g instant dry yeast', '1 tsp caster sugar', '100 g brown sugar', '70 g unsalted butter, softened', '1/2 tsp vanilla extract', '2 large eggs', '1 tsp fine salt', '1 1/4 tsp ground cinnamon', '1/2 tsp ground nutmeg', '1/2 tsp ground allspice', '440 g bread or plain flour', '140 g raisins or currants'] },
          { title: 'Crosses', items: ['60 g plain flour', '90 to 120 ml water'] },
          { title: 'Glaze', items: ['3 tbsp apricot jam', '1 tbsp water'] },
        ],
        steps: [
          'Whisk the milk, yeast and caster sugar, and leave for 5 minutes until foamy.',
          'Mix in the brown sugar, butter, vanilla, eggs, salt, spices, flour and raisins to make a soft dough.',
          'Knead for 5 to 8 minutes, until smooth and a little tacky.',
          'Cover and leave until doubled, 1 to 2 hours.',
          'Divide into {14 to 16} pieces, roll into balls and set them close together in a lined tin, about 33 x 23 cm.',
          'Cover and leave until puffy, about 1 hour. Heat the oven to 175°C.',
          'Mix the cross flour with enough water for a thick, pipeable paste. Pipe lines down the rows, then across.',
          'Bake for 20 to 25 minutes, until golden.',
          'Warm the jam with the water, sieve out any lumps and brush over the hot buns.',
        ],
      },
    ],
    notes: [FLOUR_NOTE],
  },
  {
    slug: 'berry-muffins',
    title: 'Raspberry and blueberry muffins',
    chapter: 'bakes',
    summary: 'One batter split in two: half raspberry, half blueberry.',
    makes: '12 muffins',
    minutes: 45,
    credit: { text: "Adapted from Sally's Baking Addiction.", href: 'https://sallysbakingaddiction.com/master-muffin-recipe/' },
    photos: [
      { name: 'batter', alt: 'Two bowls of muffin batter, one topped with raspberries and one with blueberries', about: 'One batter, two bowls: raspberries in one, blueberries in the other.' },
      { name: 'in-the-oven', alt: 'Two trays of berry muffins in the oven', about: 'Both trays in, filled to the top.' },
      { name: 'cooked', alt: 'A tray of golden berry muffins in red paper cases', about: 'Out of the oven, golden on top.' },
    ],
    sections: [
      {
        groups: [{ items: ['220 g plain flour', '1 tsp baking powder', '1 tsp bicarbonate of soda', '1/2 tsp fine salt', '115 g unsalted butter, softened', '100 g caster sugar', '50 g brown sugar', '120 g plain full-fat yoghurt', '2 large eggs', '1 1/2 tsp vanilla extract', '60 ml full cream milk', '95 g (3/4 cup) raspberries, fresh or frozen', '110 g (3/4 cup) blueberries, fresh or frozen'] }],
        steps: [
          'Heat the oven to 220°C and line a 12-hole muffin tin.',
          'Whisk the flour, baking powder, bicarb and salt.',
          'In a second bowl, beat the butter and both sugars until creamy. Beat in the yoghurt, eggs and vanilla.',
          'Mix in the dry ingredients on low, then the milk, stopping as soon as it comes together.',
          { text: 'Split the batter between two bowls. Fold the raspberries into one and the blueberries into the other, saving a few for the tops.', photo: 'batter' },
          'Fill the holes to the top and press on the saved berries.',
          { text: 'Bake for 5 minutes, then turn the oven down to 175°C without opening the door. Bake for another 15 to 18 minutes, until a skewer comes out clean.', photo: 'in-the-oven' },
          { text: 'Cool in the tin for 10 minutes.', photo: 'cooked' },
        ],
      },
    ],
    notes: [
      'Use frozen berries straight from the freezer, so they bleed less.',
    ],
  },
  {
    slug: 'choc-chip-cookies',
    title: 'Chocolate chunk cookies',
    chapter: 'bakes',
    summary: 'Thick, chewy cookies with big melted pockets of chocolate. The dough needs 2 hours in the fridge.',
    makes: '16 large cookies',
    credit: { text: "Adapted from Sally's Baking Addiction.", href: 'https://sallysbakingaddiction.com/chewy-chocolate-chip-cookies/' },
    photos: [
      { name: 'pile', alt: 'A pile of chocolate chunk cookies on a cooling rack', about: 'Cooling on the rack.' },
      { name: 'broken-open', alt: 'A cookie broken in half to show melted chocolate', about: 'Still soft in the middle, with a pocket of melted chocolate.' },
      { name: 'on-the-tray', alt: 'Cookies with dark chocolate chunks on a baking tray and a cooling rack', about: 'One tray cooling while the next comes out.' },
      { name: 'brownie-pizza', alt: 'A round cookie base covered in Nutella, brownie chunks and coloured sprinkles', about: 'As a pizza: Nutella, brownie chunks and sprinkles.' },
    ],
    notes: ['When buying chocolate, look for one that is mostly cocoa solids and sugar, rather than one with a lot of palm or vegetable oil.'],
    sections: [
      {
        groups: [{ items: ['280 g plain flour', '1 tsp bicarbonate of soda', '1 1/2 tsp cornflour', '1/2 tsp fine salt', '170 g unsalted butter, melted and cooled for 5 minutes', '150 g brown sugar', '100 g caster sugar', '1 large egg and 1 egg yolk', '2 tsp vanilla extract', '225 g dark chocolate, in chunks'] }],
        steps: [
          'Whisk the flour, bicarb, cornflour and salt.',
          'In a second bowl, whisk the butter with both sugars until smooth, then the egg, yolk and vanilla.',
          'Stir the wet mix into the dry to make a soft, shiny dough. Fold in the chocolate.',
          'Cover and chill for at least 2 hours, or up to 3 days.',
          'Heat the oven to 160°C and line two trays.',
          'Roll into balls of about 60 g, a little taller than they are wide, and space them well apart.',
          { text: 'Bake for 13 to 14 minutes, until the edges are just coloured and the middles still look soft.', photo: 'broken-open' },
          { text: 'Cool on the tray for 10 minutes to finish setting.', photo: 'on-the-tray' },
        ],
      },
      {
        title: 'Optional: cookie dough brownie pizza',
        optional: true,
        groups: [{ items: ['200 g Nutella', '3 or 4 brownies, broken into chunks', 'Sprinkles'] }],
        steps: [
          'Press about half of the chilled dough into a circle about 28 cm across on a lined tray, a little thicker at the edge.',
          'Bake at 160°C for 15 to 18 minutes, until golden at the edge and still soft in the middle. Cool for 20 minutes.',
          { text: 'Spread with Nutella, top with the brownie pieces and sprinkles, and cut into slices.', photo: 'brownie-pizza' },
        ],
        notes: ['The brownies recipe in this book makes the chunks.'],
      },
    ],
  },
  {
    slug: 'brownies',
    tin: { shape: 'rect', width: 23, length: 23 },
    title: 'Brownies',
    chapter: 'bakes',
    summary: 'Very fudgy, with a thin crackled top.',
    makes: '16 brownies',
    credit: { text: "Adapted from Sally's Baking Addiction.", href: 'https://sallysbakingaddiction.com/seriously-fudgy-homemade-brownies/' },
    photos: [
      { name: 'sliced', alt: 'Thick brownies with crackled tops', about: 'The thin crackled top, and the fudgy middle underneath.' },
      { name: 'in-the-tin', alt: 'A tin of brownie with a crackled top and one corner taken out', about: 'Someone could not wait for it to cool.' },
      { name: 'with-ice-cream', alt: 'A bowl of warm brownie beside scoops of vanilla ice cream', about: 'Still warm, with vanilla ice cream.' },
    ],
    sections: [
      {
        groups: [{ items: ['170 g unsalted butter, sliced', '115 g dark chocolate, chopped', '330 g caster sugar', '3 large eggs, at room temperature', '2 tsp vanilla extract', '85 g unsweetened cocoa powder', '125 g plain flour', '3/4 tsp fine salt', '180 g chocolate chips'] }],
        steps: [
          'Heat the oven to 175°C. Line a 23 cm square metal tin, leaving some paper over the sides.',
          'Melt the butter with half the chopped chocolate, over low heat or in short bursts in the microwave, stirring until smooth. Set aside to cool slightly.',
          'Beat the sugar and eggs for about 3 minutes, until pale and thick. This is what makes the crackled top.',
          'Beat in the melted chocolate and the vanilla.',
          'Sift in the cocoa and flour, add the salt and mix until just combined. Fold in the rest of the chocolate and the chips.',
          'Spread the thick batter into the tin.',
          'Bake for about 30 minutes, until a skewer comes out with a few moist crumbs.',
          { text: 'Cool completely in the tin before cutting.', photo: 'in-the-tin' },
        ],
      },
    ],
  },
  {
    slug: 'lasagna',
    tin: { shape: 'rect', width: 33, length: 22 },
    title: 'Lasagna',
    chapter: 'mains',
    summary: 'A slow beef ragu layered with pasta and cheese sauce. Plain or spinach sheets both work.',
    makes: '8 serves',
    credit: { text: 'Adapted from RecipeTin Eats, with stock in place of the wine.', href: 'https://www.recipetineats.com/lasagna/' },
    photos: [
      { name: 'baked', alt: 'A baked lasagna in a glass dish with a corner served', about: 'Golden and bubbling, with a corner already gone.' },
      { name: 'layering', alt: 'Three lasagnas being layered with meat sauce and white sauce', about: 'Three dishes on the go: pasta, ragu, then cheese sauce.' },
      { name: 'served', alt: 'A slice of lasagna with a cucumber and feta salad', about: 'A rested slice with cucumber and feta salad.' },
      { name: 'sheets', alt: 'A glass dish with a sheet of fresh pasta being laid over meat sauce', about: 'A sheet of fresh pasta going over the ragu.' },
    ],
    sections: [
      {
        title: 'Ragu',
        groups: [{ items: ['1 tbsp olive oil', '1 brown onion, finely chopped', '1 carrot, finely chopped', '1 celery stick, finely chopped', '2 garlic cloves, minced', '1 kg beef mince', '800 g tinned crushed tomato', '60 g (1/4 cup) tomato paste', '250 ml beef stock', '2 beef stock cubes', '2 bay leaves', '1/2 tsp dried thyme', '1/2 tsp dried oregano', '2 tsp Worcestershire sauce', '1 to 2 tsp caster sugar, if it needs it'] }],
        steps: [
          'Cook the onion, carrot, celery and garlic gently in the oil for about 10 minutes, until soft.',
          'Turn up the heat, add the mince and brown it, breaking it up as you go.',
          'Add the crushed tomato, tomato paste, stock, stock cubes, bay leaves, herbs and Worcestershire sauce, and bring to a simmer.',
          'Cover and cook on low for 1 1/2 to 2 hours, stirring now and then, until thick. Remove the bay leaves, season, and add the sugar if it tastes sharp.',
        ],
      },
      {
        title: 'Cheese sauce',
        groups: [{ items: ['60 g unsalted butter', '75 g (1/2 cup) plain flour', '1 litre full cream milk', '200 g (2 cups) grated gruyere or cheddar', 'A pinch of ground nutmeg', 'Salt and black pepper'] }],
        steps: [
          'Melt the butter, stir in the flour and cook for 1 minute.',
          'Whisk in the milk a little at a time, so it stays smooth.',
          'Stir over medium heat until it coats the back of a spoon.',
          'Take off the heat, then stir in the cheese, nutmeg, salt and pepper.',
        ],
      },
      {
        title: 'Layering',
        groups: [{ items: ['350 g lasagna sheets, fresh or dried', '150 g (1 1/2 cups) grated mozzarella'] }],
        steps: [
          'Heat the oven to 180°C. Spread a little ragu over the base of a 33 x 22 cm dish.',
          { text: 'Layer pasta, ragu and cheese sauce three times.', photo: 'layering' },
          'Finish with a last layer of pasta, the rest of the cheese sauce and the mozzarella.',
          'Bake for 25 minutes with fresh sheets, or 35 to 40 with dried, until golden, bubbling and tender to a knife.',
          { text: 'Rest for 10 to 15 minutes so it holds its shape.', photo: 'served' },
        ],
      },
    ],
  },
  {
    slug: 'marry-me-gnocchi',
    title: 'Marry me gnocchi',
    chapter: 'mains',
    summary: 'Soft pumpkin gnocchi in a garlicky sun-dried tomato sauce.',
    makes: '4 serves',
    credit: { text: 'The sauce is adapted from Modern Honey. The pumpkin gnocchi is my own mix.', href: 'https://www.modernhoney.com/marry-me-gnocchi/' },
    photos: [
      { name: 'finished', alt: 'Gnocchi in tomato sauce topped with chopped herbs, in a cast iron pan', about: 'Gnocchi folded through the sauce, with herbs on top.' },
      { name: 'making-gnocchi', alt: 'Freshly cut gnocchi on a floured board', about: 'Cutting the pumpkin dough on a floured board.' },
    ],
    sections: [
      {
        title: 'Pumpkin gnocchi',
        groups: [{ items: ['300 g pumpkin, peeled and cubed', '1 large egg', '1/2 tsp fine salt', '190 g (1 1/4 cups) plain flour, plus more for dusting'] }],
        steps: [
          'Steam the pumpkin for 15 to 20 minutes, or roast it at 200°C for about 30 minutes, until a knife goes through easily. Mash it smooth and leave it uncovered until cool, so it dries out.',
          'Mix in the egg and salt, then the flour, until you have a soft dough. Add a little more flour only if it is too sticky to roll.',
          { text: 'On a floured board, roll into ropes about 2 cm thick and cut into 2 cm pieces.', photo: 'making-gnocchi' },
          'Cook in batches in salted boiling water. Once they float, give them another minute, then lift out.',
        ],
      },
      {
        title: 'Sauce',
        groups: [{ items: ['2 tbsp unsalted butter', '1/2 brown onion, finely diced', '4 garlic cloves, minced', '2 tbsp tomato paste', '250 ml chicken stock', '200 ml thickened cream', '110 g sun-dried tomatoes in oil, chopped', '1/2 tsp fine salt', '1/2 tsp black pepper', '1/4 to 1/2 tsp chilli flakes', '60 g grated parmesan', 'A handful of chopped fresh parsley or basil'] }],
        steps: [
          'Cook the onion in the butter for 6 to 7 minutes, until soft. Add the garlic and tomato paste for 1 more.',
          'Add the stock, cream, sun-dried tomatoes, salt, pepper and chilli. Simmer for about 5 minutes, until it thickens.',
          'Stir in the parmesan, then fold through the cooked gnocchi for a minute or two.',
          'Top with the herbs.',
        ],
      },
    ],
    notes: [
      FLOUR_NOTE,
      'Short on time? Use {500 g} of shop-bought gnocchi and simmer it in the sauce for 5 minutes.',
    ],
  },
  {
    slug: 'fresh-pasta',
    title: 'Fresh egg pasta',
    chapter: 'mains',
    summary: 'Four eggs, a pile of flour and a couple of dining chairs to dry it on.',
    makes: '4 serves',
    credit: { text: 'The classic ratio: 1 egg to 100 g of flour.' },
    photos: [
      { name: 'drying', alt: 'Long strands of fresh pasta drying over the backs of dining chairs', about: 'Drying over the backs of the dining chairs.' },
      { name: 'eggs-in-flour', alt: 'Four eggs in a well of flour on the bench', about: 'Four eggs in a well of flour, before mixing.' },
    ],
    sections: [
      {
        groups: [{ items: ['400 g 00 or plain flour, plus more for dusting', '4 large eggs', 'A pinch of salt'] }],
        steps: [
          { text: 'Pile the flour on the bench and make a well in the middle. Crack in the eggs and add the salt.', photo: 'eggs-in-flour' },
          'Beat the eggs with a fork, slowly pulling in flour from the sides, until it turns into a rough dough.',
          'Knead for about 10 minutes, until smooth and springy. Wet your hands if it is dry, or dust with flour if it sticks.',
          'Wrap and rest at room temperature for 30 minutes.',
          'Cut into 4 pieces and keep the rest covered as you work. Roll out each one to 1 to 2 mm, by hand or with a machine.',
          'Dust with flour, fold loosely and cut into strips.',
          { text: 'Hang over a clean rack or chair back for 15 to 30 minutes, so the strands do not stick.', photo: 'drying' },
          'Boil in plenty of salted water for 2 to 4 minutes, tasting as you go.',
        ],
      },
    ],
    notes: [FLOUR_NOTE],
  },
  {
    slug: 'shakshuka',
    title: 'Shakshuka',
    chapter: 'mains',
    summary: 'Eggs baked in a spiced tomato and capsicum sauce, with plenty of feta.',
    makes: '2 to 3 serves',
    minutes: 30,
    credit: { text: 'Adapted from RecipeTin Eats, with feta added.', href: 'https://www.recipetineats.com/shakshuka-baked-eggs/' },
    photos: [
      { name: 'cooking', alt: 'Shakshuka with three egg yolks and cubes of feta in a cast iron pan', about: 'Eggs in their dents with feta around them.' },
      { name: 'with-feta', alt: 'Shakshuka covered in crumbled feta', about: 'Plenty of crumbled feta while the whites start to set.' },
      { name: 'on-the-table', alt: 'A wide pan of shakshuka with eggs and cubes of feta, on the table', about: 'A big pan for sharing, straight to the table.' },
      { name: 'before', alt: 'A skillet of shakshuka beside a plate of flatbread', about: 'Before.' },
      { name: 'after', alt: 'The same skillet scraped clean, with one piece of flatbread left', about: 'After.' },
      { name: 'from-a-restaurant', alt: 'Shakshuka with feta and microgreens in a small pot, with toasted bread', about: 'Not mine: a restaurant one, for ideas on serving it.' },
    ],
    sections: [
      {
        groups: [{ items: ['2 tbsp olive oil', '1 small red onion, sliced', '1 garlic clove, minced', '1 small red capsicum, sliced', '1 tomato, diced', '400 g tinned crushed tomato', '1 tbsp tomato paste', '125 ml vegetable stock or water', '1 tsp sweet paprika', '1 tsp ground cumin', 'A pinch of cayenne pepper', '1/2 tsp fine salt', 'Black pepper', '4 large eggs', '100 g feta', 'Fresh parsley or coriander, and crusty bread to serve'] }],
        steps: [
          'Heat the oven to 180°C. Soften the onion and garlic in the oil in an ovenproof pan for 2 minutes.',
          'Add the capsicum for 1 minute, then the fresh tomato for 2, until it breaks down.',
          'Stir in the tinned tomato, paste, stock, spices, salt and pepper. Simmer for about 5 minutes, until thick but still saucy.',
          { text: 'Make {4} dents in the sauce and crack in the eggs. Crumble the feta around them.', photo: 'cooking' },
          { text: 'Leave on the heat for 1 minute, so the whites start to set.', photo: 'with-feta' },
          'Bake for 7 to 12 minutes, until the whites are set and the yolks are how you like them.',
          'Scatter with herbs and serve with bread.',
        ],
      },
    ],
  },
  {
    slug: 'chicken-pot-pie',
    title: 'Chicken pot pie',
    chapter: 'mains',
    summary: 'Creamy chicken, peas and carrots under browned mashed potato instead of pastry.',
    makes: '6 serves',
    credit: { text: "Adapted from Sally's Baking Addiction, with mash in place of the pastry.", href: 'https://sallysbakingaddiction.com/double-crust-chicken-pot-pie/' },
    photos: [{ name: 'slice', alt: 'A slice of chicken pot pie on a blue and white plate', about: 'Chicken, peas and carrots under the browned mash.' }],
    sections: [
      {
        title: 'Filling',
        groups: [{ items: ['500 g chicken breast or thigh, boneless and skinless', '130 g carrots, diced', '1 celery stick, sliced', '70 g unsalted butter', '1/2 brown onion, chopped', '1 garlic clove, minced', '45 g (1/3 cup) plain flour', '3/4 tsp fine salt', '1/2 tsp black pepper', '1 tsp dried thyme', '420 ml chicken stock', '160 ml thickened cream or full cream milk', '125 g frozen peas'] }],
        steps: [
          'Cover the chicken, carrots and celery with water and simmer for 12 to 15 minutes, until the chicken is cooked through. Drain, then shred the chicken.',
          'Cook the onion and garlic in the butter until soft. Stir in the flour, salt, pepper and thyme for 1 minute.',
          'Whisk in the stock and cream until smooth, then simmer for about 10 minutes, until very thick.',
          'Stir in the chicken, vegetables and peas, and spoon into a baking dish that holds about 2 litres.',
        ],
      },
      {
        title: 'Mash top',
        groups: [{ items: ['1 kg floury potatoes, peeled and chopped', '60 g unsalted butter', '80 ml full cream milk', 'Salt'] }],
        steps: [
          'Boil the potatoes in salted water for 15 to 20 minutes, until a knife slides through. Drain and let them steam dry for a minute.',
          'Mash with the butter and milk, and season.',
          'Heat the oven to 200°C. Spread the mash over the filling and rough up the top with a fork.',
          'Bake for 25 to 30 minutes, until bubbling and well browned. Rest for 10 minutes.',
        ],
      },
    ],
  },
  {
    slug: 'french-onion-chuck-roast',
    title: 'French onion chuck roast',
    chapter: 'mains',
    summary: 'Beef braised for hours in a pan of deeply browned onions, until it falls apart.',
    makes: '6 serves',
    minutes: 300,
    credit: { text: 'Adapted from The Recipe Critic, with stock in place of the wine.', href: 'https://therecipecritic.com/french-onion-pot-roast/' },
    photos: [{ name: 'in-the-pan', alt: 'Beef in a cast iron pan surrounded by caramelised onions', about: 'The beef sitting in a bed of dark, sweet onions.' }],
    sections: [
      {
        groups: [{ items: ['1.4 kg beef chuck roast', 'Salt and black pepper', '4 tbsp olive oil', '3 large brown onions, thickly sliced', '3 garlic cloves, minced', '1 tsp dried oregano', '1 tsp dried thyme', '2 tbsp plain flour', '2 tbsp tomato paste', '1 litre beef stock', '3 tbsp Worcestershire sauce', '1 tbsp Dijon mustard'] }],
        steps: [
          'Optional: microwave the sliced onions for a few minutes first. It helps break down their cell walls, so they caramelise faster in the pan later.',
          'Season the beef well. Heat half the oil in a heavy ovenproof pan and brown the beef for about 3 minutes on each side. Set aside.',
          'Turn the heat to medium. Add the rest of the oil and the onions, cover, and cook for 10 to 15 minutes, until soft.',
          'Uncover and cook for another 10 to 15 minutes, stirring now and then, until deep brown. Heat the oven to 160°C.',
          'Stir in the garlic and herbs for a minute or two, then the tomato paste until it darkens a little, then the flour.',
          'Slowly whisk in the stock, Worcestershire sauce and Dijon mustard.',
          'Return the beef, spoon the onions over it and cover tightly.',
          { text: 'Braise in the oven for about 4 hours, until it pulls apart with a fork.', photo: 'in-the-pan' },
          'Taste for salt and serve with the onions.',
        ],
      },
    ],
    notes: [
      'I originally made this with the osso bucco cut, but chuck works just as well. With osso bucco, the marrow makes the onions richer.',
    ],
  },
  {
    slug: 'tiramisu',
    tin: { shape: 'rect', width: 23, length: 33 },
    title: 'Tiramisu',
    chapter: 'sweets',
    summary: 'Two layers of coffee-soaked biscuits and mascarpone cream, with no alcohol. Make it the day before.',
    makes: '12 serves',
    credit: { text: "Adapted from Sally's Baking Addiction, without the alcohol.", href: 'https://sallysbakingaddiction.com/tiramisu/' },
    photos: [
      { name: 'slice', alt: 'A layered slice of tiramisu with a fork', about: 'The layers, after a night in the fridge.' },
      { name: 'whole', alt: 'A glass dish of tiramisu dusted with cocoa', about: 'Dusted thickly with cocoa.' },
      { name: 'ingredients', alt: 'Packets of sponge finger biscuits, two jars of cream and a lemon', about: 'Sponge fingers and cream, ready to go.' },
    ],
    sections: [
      {
        photo: 'ingredients',
        groups: [{ items: ['240 ml very strong coffee, cooled','40 to 45 sponge finger biscuits', '450 g mascarpone', '4 very fresh large eggs, separated', '100 g caster sugar', '480 ml thickened cream', '1/2 tsp vanilla extract', 'A pinch of salt', 'Unsweetened cocoa powder, to dust'] }],
        steps: [
          'Whisk the yolks with half the sugar in a bowl over simmering water for about 5 minutes, until pale and foamy. Whisk into the mascarpone until smooth.',
          'Whip the cream and vanilla to medium peaks and fold into the mascarpone.',
          'With clean beaters, whip the egg whites and salt until foamy. Add the rest of the sugar slowly and whip to stiff peaks, then fold in gently.',
          'Dip half the biscuits in the coffee, a quick dip on each side, and line a 23 x 33 cm dish.',
          'Spread over half the cream. Repeat with the rest of the biscuits and cream.',
          { text: 'Chill for 2 to 3 hours, then dust thickly with cocoa.', photo: 'whole' },
          'Cover and chill for another 8 hours before slicing.',
        ],
      },
    ],
    notes: [
      'The egg whites stay raw. Use pasteurised eggs, or leave the whites out, if you are serving anyone pregnant, very young, elderly or unwell.',
    ],
  },
  {
    slug: 'pecan-pie',
    tin: { shape: 'round', across: 23 },
    title: 'Pecan pie',
    chapter: 'sweets',
    summary: 'A brown sugar and golden syrup filling under rings of whole pecans.',
    makes: '8 to 10 serves',
    credit: { text: "Adapted from Sally's Baking Addiction, with golden syrup in place of corn syrup.", href: 'https://sallysbakingaddiction.com/my-favorite-pecan-pie-recipe/' },
    photos: [{ name: 'finished', alt: 'Pecan pie with rings of whole pecans and one slice missing', about: 'Rings of whole pecans, with one slice already taken.' }],
    sections: [
      {
        title: 'Pastry',
        groups: [{ items: ['160 g plain flour', '1 tsp caster sugar', '1/2 tsp fine salt', '115 g cold unsalted butter, cubed', 'About 60 ml ice water'] }],
        steps: [
          'Mix the flour, sugar and salt. Cut in the butter until the biggest bits are the size of peas.',
          'Add the water a tablespoon at a time, stopping as soon as the dough clumps together.',
          'Press into a disc, wrap and chill for at least 2 hours.',
        ],
      },
      {
        title: 'Filling',
        groups: [{ items: ['250 g pecan halves', '3 large eggs', '240 ml golden syrup', '100 g brown sugar', '55 g unsalted butter, melted and cooled', '1 1/2 tsp vanilla extract', '1/2 tsp fine salt', '1/2 tsp ground cinnamon'] }],
        steps: [
          'Roll the pastry to a 30 cm circle, line a 23 cm pie dish and crimp the edge. Chill for 20 minutes and heat the oven to 175°C.',
          'Line the pastry with baking paper and weights. Bake for 15 minutes, then remove the weights and bake for 5 more.',
          'Chop about a third of the pecans and scatter them in the case.',
          'Whisk the eggs, syrup, sugar, butter, vanilla, salt and cinnamon until smooth. Pour over the pecans.',
          'Arrange the whole pecans on top in rings, starting from the outside.',
          'Bake for 50 to 55 minutes, until puffed at the edges with a slight wobble in the middle. Cover the crust with foil after 20 minutes.',
          'Cool completely, so the filling sets.',
        ],
      },
    ],
  },
  {
    slug: 'berry-lattice-pie',
    tin: { shape: 'round', across: 23 },
    title: 'Berry lattice pie',
    chapter: 'sweets',
    summary: 'Whatever mixed berries you have, in a butter pastry with a wide woven top.',
    makes: '8 serves',
    credit: { text: "Adapted from Sally's Baking Addiction.", href: 'https://sallysbakingaddiction.com/triple-berry-pie-recipe/' },
    photos: [
      { name: 'finished', alt: 'A golden lattice pie with dark red filling showing through', about: 'The lattice after baking, with the berries showing through.' },
      { name: 'mulberries', alt: 'A steel bowl of dark homegrown mulberries', about: 'Homegrown mulberries, picked for the pie.' },
    ],
    sections: [
      {
        title: 'Pastry',
        groups: [{ items: ['315 g plain flour', '2 tsp caster sugar', '1 tsp fine salt', '225 g cold unsalted butter, cubed', 'About 120 ml ice water'] }],
        steps: [
          'Mix the flour, sugar and salt. Cut in the butter until the biggest bits are the size of peas.',
          'Add the water a tablespoon at a time, stopping as soon as the dough clumps together.',
          'Divide into 2 discs, wrap and chill for at least 2 hours.',
        ],
      },
      {
        title: 'Filling and lattice',
        groups: [{ items: ['About 800 g mixed berries, any mix and any amount of each: mulberries, cherries and frozen berries all work', '200 g caster sugar', '1/4 tsp ground cinnamon', '40 g cornflour', '1 tbsp lemon juice', '1 tsp lemon zest', '1 tsp vanilla extract', '1 large egg beaten with 1 tbsp full cream milk'] }],
        steps: [
          { text: 'Pit any cherries and pinch the stalks off any mulberries. Frozen berries can go in without thawing.', photo: 'mulberries' },
          'Set aside about a quarter of the berries. Cook the rest with the sugar and cinnamon over medium heat for about 5 minutes, until the juices run.',
          'Mix the cornflour and lemon juice with a few spoonfuls of the warm juice until smooth. Stir it into the pan and simmer for 1 to 2 minutes, until thick.',
          'Off the heat, stir in the zest, vanilla and saved berries. Leave to cool.',
          'Heat the oven to 220°C. Roll one disc of pastry to 30 cm, line a 23 cm pie dish and add the filling. Put it in the fridge.',
          'Roll out the second disc, cut it into wide strips and weave them over the top. Trim, crimp and brush with the egg.',
          'Bake for 20 minutes, then turn down to 190°C. Bake for another 45 to 50 minutes, until the juices bubble in the middle. Cover the edges with foil if they brown early.',
          'Cool for at least 5 hours, or the filling will run.',
        ],
        notes: ['I used a mix of mulberries, cherries and frozen berries. The sugar and cornflour suit about {800 g} of fruit, so scale them if you use much more or less.'],
      },
    ],
  },
  {
    slug: 'sticky-date-pudding',
    title: 'Sticky date pudding',
    chapter: 'sweets',
    summary: 'Small, dark date puddings soaked in butterscotch sauce while they are still hot.',
    makes: '7 to 9 serves',
    credit: { text: 'Adapted from RecipeTin Eats.', href: 'https://www.recipetineats.com/sticky-toffee-pudding/' },
    photos: [{ name: 'finished', alt: 'A small sticky date pudding in caramel sauce on a blue and white plate', about: 'Soaked in butterscotch sauce while hot.' }],
    sections: [
      {
        title: 'Puddings',
        groups: [{ items: ['280 g pitted dates, chopped', '1 tsp bicarbonate of soda', '250 ml boiling water', '80 g unsalted butter, softened', '55 g (1/4 cup) brown sugar', '2 large eggs', '190 g (1 1/4 cups) plain flour', '1 1/2 tsp baking powder'] }],
        steps: [
          'Stir the dates, bicarb and boiling water together. Leave for 10 minutes, then mash well.',
          'Heat the oven to 180°C and grease individual moulds or a large muffin tin.',
          'Beat the butter and sugar until creamy, then beat in the eggs one at a time.',
          'Fold in the flour and baking powder, then the date mixture with all its liquid.',
          'Fill the moulds two thirds full and bake for about 25 minutes, until a skewer comes out clean.',
        ],
      },
      {
        title: 'Butterscotch sauce',
        groups: [{ items: ['220 g (1 cup) brown sugar', '375 ml thickened cream', '70 g unsalted butter', '1/2 tsp vanilla extract'] }],
        steps: [
          'Put everything in a saucepan and stir over medium heat until the butter melts. Simmer for 2 minutes.',
          'Poke holes in the hot puddings, spoon a little sauce over each and leave for 10 minutes to soak in.',
          'Turn out and serve with the rest of the sauce.',
        ],
      },
    ],
  },
  {
    slug: 'date-peanut-bars',
    tin: { shape: 'rect', width: 20, length: 20 },
    title: 'Date and peanut bars',
    chapter: 'sweets',
    summary: 'A peanut and oat base, a dark layer of baked dates and a thick coat of chocolate.',
    makes: 'About 16 bars',
    credit: { text: 'General method.' },
    photos: [
      { name: 'in-the-tin', alt: 'Melted chocolate being spread over a tin of date and peanut bars', about: 'Spreading the melted chocolate over the date layer.' },
      { name: 'close-up', alt: 'A date and peanut bar with a bite-sized cross section showing', about: 'The layers: peanut base, dates and a coat of chocolate.' },
    ],
    sections: [
      {
        title: 'Peanut base',
        groups: [{ items: ['150 g rolled oats', '130 g peanut butter', '80 g honey', '1 large egg', '1/2 tsp fine salt', '80 g roasted peanuts, roughly chopped'] }],
        steps: [
          'Heat the oven to 175°C and line a 20 cm square tin, leaving paper over the sides.',
          'Blitz the oats to a coarse flour. Mix in the peanut butter, honey, egg and salt, then the peanuts.',
          'Press firmly into the tin and bake for 12 minutes.',
        ],
      },
      {
        title: 'Dates and chocolate',
        groups: [{ items: ['300 g pitted dates', '125 ml boiling water', '2 tbsp unsweetened cocoa powder', 'A pinch of salt', '150 g dark or milk chocolate'] }],
        steps: [
          'Soak the dates in the boiling water for 10 minutes. Blend with their water, the cocoa and the salt to a thick paste.',
          'Spread over the base and bake for another 15 minutes, until the top looks dry. Cool completely.',
          { text: 'Melt the chocolate and spread it over the top.', photo: 'in-the-tin' },
          { text: 'Chill for about 1 hour, until set, then cut into bars. Keep them in the fridge.', photo: 'close-up' },
        ],
      },
    ],
  },
  {
    slug: 'caramelised-banana-toast',
    title: 'Caramelised banana toast',
    chapter: 'sweets',
    summary: 'Banana fried in butter and brown sugar, with chocolate melting into it.',
    makes: '1 serve',
    minutes: 10,
    credit: { text: 'General method.' },
    photos: [{ name: 'finished', alt: 'Toast topped with caramelised banana halves and chocolate buttons', about: 'Chocolate buttons going soft on the hot banana.' }],
    sections: [
      {
        groups: [{ items: ['1 thick slice of sourdough', '1 banana, ripe but firm', '10 g unsalted butter', '2 tsp brown sugar', 'A pinch of ground cinnamon', 'A small handful of chocolate buttons', 'A pinch of flaky salt'] }],
        steps: [
          'Toast the bread. Cut the banana in half across, then lengthways.',
          'Melt the butter in a frying pan over medium heat and sprinkle in the sugar and cinnamon.',
          'Fry the banana cut side down for 2 minutes, until deep golden. Turn gently and cook for 1 more.',
          'Lay it on the toast and spoon over any caramel from the pan.',
          'Top with the chocolate while it is hot, then the salt.',
        ],
      },
    ],
  },
  {
    slug: 'mango-lassi',
    title: 'Mango lassi',
    chapter: 'sweets',
    summary: 'Thick, cold and ready in five minutes.',
    makes: '2 to 3 glasses',
    minutes: 5,
    credit: { text: 'General method.' },
    photos: [{ name: 'in-the-blender', alt: 'Thick mango lassi in a blender jug', about: 'Blended until completely smooth.' }],
    sections: [
      {
        groups: [{ items: ['300 g ripe mango flesh, fresh or tinned pulp', '250 g plain full-fat yoghurt', '125 ml cold full cream milk', '1 to 2 tbsp caster sugar or honey, to taste', 'A pinch of ground cardamom', 'A small pinch of salt', 'A handful of ice'] }],
        steps: [
          { text: 'Blend everything until completely smooth.', photo: 'in-the-blender' },
          'Taste and adjust the sugar. Add more milk if it is too thick.',
          'Serve straight away, or chill for up to a day and stir before pouring.',
        ],
      },
    ],
  },
  {
    slug: 'kabuli-palao',
    title: 'Kabuli palao',
    chapter: 'mains',
    summary: 'Afghan rice steamed over tender lamb, finished with sweet carrots and raisins.',
    makes: '6 serves',
    credit: { text: 'General method.' },
    photos: [{ name: 'finished', alt: 'A large pot of rice covered in carrot strips and raisins', about: 'Carrots and raisins piled on top of the rice.' }],
    sections: [
      {
        title: 'Lamb and broth',
        groups: [
          { items: ['1 kg lamb shoulder or chicken pieces, on the bone', '2 brown onions, thinly sliced', '4 tbsp neutral oil, such as canola', '3 garlic cloves, minced', '2 tsp fine salt', '1 litre water'] },
          { title: 'Palao spice', items: ['1 tbsp ground cumin', '1 tsp ground cardamom', '1/2 tsp ground cinnamon', '1/4 tsp ground cloves', '1/2 tsp black pepper'] },
        ],
        steps: [
          'Mix the palao spices together and set aside. Fry the onions in the oil over medium heat for 15 to 20 minutes, until deep brown. This gives the rice its colour and most of its flavour.',
          'Add the meat and brown it all over, then add the garlic for a minute.',
          'Add the salt, half the spice mix and the water. Cover and simmer until tender: about 45 minutes for chicken, 1 1/2 hours for lamb.',
          'Lift the meat out and keep the broth.',
        ],
      },
      {
        title: 'Carrots and raisins',
        groups: [{ items: ['3 large carrots, cut into thin matchsticks', '2 tbsp unsalted butter or neutral oil', '2 tbsp caster sugar', '100 g raisins', 'Slivered almonds and pistachios (optional)'] }],
        steps: [
          'Cook the carrots in the butter with half the sugar over medium heat for 8 to 10 minutes, until soft and a little caramelised.',
          'Add the raisins and cook for 1 to 2 minutes, until they plump up. Set aside with the nuts.',
          'Melt the rest of the sugar in a spoonful of oil until dark amber, then carefully stir it into the hot broth.',
        ],
      },
      {
        title: 'Rice',
        groups: [{ items: ['600 g basmati rice', 'Salt, for the water'] }],
        steps: [
          'Rinse the rice until the water runs clear, then soak it for at least 1 hour.',
          'Boil in plenty of salted water until three quarters cooked, about 5 minutes, then drain.',
          'Put the meat in a heavy pot, pile the rice over it, sprinkle with the rest of the spice and pour over about {250 ml} of the broth.',
          { text: 'Poke a few holes through the rice and put the carrots and raisins on top.', photo: 'finished' },
          'Wrap the lid in a tea towel, cover tightly and steam on the lowest heat for 30 to 40 minutes.',
          'Serve the rice heaped over the meat, with the carrots and raisins on top.',
        ],
      },
    ],
    notes: ['Keep the carrots wrapped in foil on one side of the pot if you like them bright rather than soft.'],
  },
  {
    slug: 'shami-kebab',
    title: 'Shami kebab',
    chapter: 'mains',
    summary: 'Soft patties of slow-simmered beef and split chickpeas with warm spices, fresh herbs and red onion, fried until deep brown.',
    makes: 'About 14 kebabs',
    credit: { text: 'General method.' },
    photos: [
      { name: 'in-the-pan', alt: 'Five shami kebabs frying in oil in a cast iron pan', about: 'Frying in cast iron, with space between them so they brown.' },
      { name: 'cooked', alt: 'A dish of deep brown shami kebabs resting on paper', about: 'A batch out of the pan, resting on paper.' },
    ],
    sections: [
      {
        title: 'Beef and dal',
        groups: [
          { items: ['500 g boneless beef chuck, in 3 cm cubes', '150 g chana dal (split chickpeas)', '1 brown onion, roughly chopped', '1 tbsp ginger garlic paste', '1 1/2 tsp fine salt', '750 ml water'] },
          { title: 'Spices', items: ['1 tsp ground cumin', '1 tsp ground coriander', '1 tsp garam masala', '1 tsp chilli flakes', '1/2 tsp ground turmeric', '1/2 tsp black pepper', '1 cinnamon stick', '1 bay leaf'] },
        ],
        steps: [
          'Rinse the dal until the water runs clear. Soak it in plenty of cold water for 1 hour, then drain.',
          'Meanwhile, put the beef, onion, ginger garlic paste, salt, all the spices and the {750 ml} of water in a heavy pot. Bring to the boil, then cover and simmer on low for 45 minutes.',
          'Add the drained dal. Cover and simmer for another 40 to 50 minutes, until the beef pulls apart with a fork and the dal squashes easily between your fingers. Add a splash of hot water if the pot dries out before then.',
          'Take out the cinnamon stick and bay leaf. Turn the heat up to medium and cook with the lid off, stirring so it does not catch, until all the liquid has gone. The mixture has to be dry, or the kebabs will fall apart in the pan.',
          'Leave until cool enough to handle, then pulse in a food processor, or pound and mash by hand, to a thick paste with a few shreds of beef still in it.',
        ],
      },
      {
        title: 'Shaping and frying',
        groups: [{ items: ['1 large egg', '1/2 red onion, finely chopped', 'A handful of fresh coriander, chopped', '2 fresh green chillies, finely chopped', '1 tbsp lemon juice', '4 tbsp neutral oil, such as canola, for frying'] }],
        steps: [
          'Mix the egg, red onion, coriander, chillies and lemon juice into the cooled paste.',
          'Squeeze a spoonful in your hand. It should hold together without sticking to you. If it is too wet, chill it for 30 minutes and try again.',
          'With damp hands, shape into {14} patties about 6 cm across and 2 cm thick, pressing any cracks at the edges closed. Chill for 30 minutes to firm up.',
          { text: 'Heat a thin layer of the oil in a heavy pan over medium heat. Fry the kebabs in batches, with space between them, for 3 to 4 minutes a side, until deep brown and hot in the middle. Turn them once only, gently, and add more oil for each batch.', photo: 'in-the-pan' },
          { text: 'Rest on paper towel for a minute and serve hot, with naan, yoghurt and sliced onion.', photo: 'cooked' },
        ],
        notes: ['To freeze, stop after shaping. Freeze flat with baking paper between the layers for up to 3 months, then thaw in the fridge before frying.'],
      },
    ],
    notes: ['Lamb shoulder works the same way in place of the beef.'],
  },
  {
    slug: 'kung-pao-chicken',
    title: 'Kung pao chicken',
    chapter: 'mains',
    summary: 'Chicken with Sichuan peppercorns, chilli, ginger and spring onion in a glossy peanut butter sauce.',
    makes: '6 serves',
    credit: { text: 'My own version, written up from my list of ingredients. Adapt it as you like.' },
    photos: [{ name: 'finished', alt: 'A wide pot of chicken in an orange peanut sauce with spring onions', about: 'Saucy, with spring onion through it.' }],
    sections: [
      {
        groups: [
          { title: 'Chicken', items: ['1 kg chicken thigh or breast, boneless and skinless, in bite-sized pieces', '2 tbsp light soy sauce', '2 tbsp cornflour (corn starch)'] },
          { title: 'Sauce', items: ['3 tbsp light soy sauce', '2 tbsp Chinese black vinegar or rice vinegar', '1 1/2 tbsp caster sugar', '3 tbsp peanut butter, smooth', '2 tsp toasted sesame oil', '1 tsp cornflour', '150 ml water'] },
          { title: 'Stir fry', items: ['3 tbsp peanut oil', '2 tsp Sichuan peppercorns', 'Dried chillies or chilli flakes, to taste', '4 garlic cloves, sliced', '1 tbsp grated ginger', '6 spring onions, whites and greens separated', '1 red capsicum, diced (optional)'] },
        ],
        steps: [
          'Mix the chicken with the soy sauce and cornflour. Leave for 15 to 30 minutes.',
          'Whisk all the sauce ingredients until the peanut butter is smooth.',
          'Warm the peanut oil over low heat and toast the peppercorns for a minute, until fragrant. Scoop them out if you would rather not bite one.',
          'Turn the heat to high and brown the chicken in batches, 3 to 4 minutes each. Set it aside; it finishes cooking in the sauce.',
          'Fry the chillies, garlic, ginger, spring onion whites and capsicum for 1 to 2 minutes.',
          'Return the chicken, pour in the sauce and simmer for 3 to 5 minutes, until thick and glossy and the chicken is cooked through.',
          { text: 'Stir in the spring onion greens, taste, and adjust the vinegar, sugar and chilli. Serve with rice.', photo: 'finished' },
        ],
      },
    ],
  },
  {
    slug: 'naan',
    title: 'Naan',
    chapter: 'bakes',
    summary: 'Three ingredients and a hot pan: yoghurt, flour and salt.',
    makes: '6 naan',
    photos: [{ name: 'on-the-tawa', alt: 'A browned naan cooking on a flat tawa on the stove', about: 'Flipped on the tawa once the brown spots show.' }],
    sections: [
      {
        groups: [{ items: ['300 g plain flour', '220 g plain full-fat yoghurt', '1 tsp fine salt'] }],
        steps: [
          'Mix the flour and salt, then add the yoghurt and bring it together into a soft dough.',
          'Knead for 3 to 4 minutes, until smooth. Add a spoon of water if it is dry, or flour if it sticks.',
          'Cover and rest for 30 minutes.',
          'Cut into {6} pieces and roll each one thin on a floured bench.',
          { text: 'Cook on a very hot tawa or heavy pan for 1 to 2 minutes a side, until blistered and brown in spots.', photo: 'on-the-tawa' },
          'Stack in a clean tea towel as they come off, so they stay soft.',
        ],
      },
    ],
    notes: ['Brush with melted unsalted butter or garlic butter while hot, if you like.'],
  },
  {
    slug: 'apple-pie',
    tin: { shape: 'round', across: 23 },
    title: 'Apple pie',
    chapter: 'sweets',
    summary: 'Granny Smith apples simmered with lemon, cinnamon and nutmeg, under a butter pastry lattice.',
    makes: '8 serves',
    credit: { text: 'My way with the apples, on a standard butter pastry.' },
    photos: [{ name: 'finished', alt: 'A deep golden apple pie with a woven lattice top', about: 'The lattice, baked until deep golden.' }],
    sections: [
      {
        title: 'Pastry',
        groups: [{ items: ['315 g plain flour', '2 tsp caster sugar', '1 tsp fine salt', '225 g cold unsalted butter, cubed', 'About 120 ml ice water'] }],
        steps: [
          'Mix the flour, sugar and salt. Rub in the butter until the biggest bits are the size of peas.',
          'Add the water a tablespoon at a time, stopping as soon as the dough clumps together.',
          'Divide into 2 discs, wrap and chill for at least 2 hours.',
        ],
      },
      {
        title: 'Apples and baking',
        groups: [{ items: ['1.2 kg Granny Smith apples, peeled, cored and sliced', '2 tbsp lemon juice', '100 g caster sugar', '1 cinnamon stick', '1/4 tsp ground nutmeg', '2 tbsp cornflour', '1 tbsp unsalted butter', '1 large egg beaten with 1 tbsp full cream milk'] }],
        steps: [
          'Start by simmering the apples with the lemon juice, sugar, cinnamon stick and nutmeg, covered, over medium-low heat for 8 to 10 minutes, until just tender but holding their shape.',
          'Mix the cornflour with {2 tbsp} cold water, stir it in and cook for 1 minute, until the juices thicken. Stir in the butter.',
          'Take out the cinnamon stick and cool the filling completely.',
          'Heat the oven to 200°C. Roll one disc to 30 cm, line a 23 cm pie dish and fill it.',
          'Roll the second disc, cut into strips and weave them over the top. Trim, crimp and brush with the egg.',
          { text: 'Bake for 20 minutes, then turn down to 180°C for another 30 to 35 minutes, until deep golden. Cover the edges with foil if they brown early.', photo: 'finished' },
          'Cool for at least 2 hours, so the filling holds when you slice it.',
        ],
      },
    ],
  },
  {
    slug: 'profiteroles',
    title: 'Profiteroles',
    chapter: 'sweets',
    summary: 'Crisp choux puffs filled with vanilla cream, with chocolate sauce and icing sugar.',
    makes: 'About 20',
    credit: { text: 'General method.' },
    photos: [{ name: 'finished', alt: 'Three large profiteroles drizzled with chocolate and dusted with icing sugar', about: 'Chocolate drizzle and plenty of icing sugar.' }],
    sections: [
      {
        title: 'Choux puffs',
        groups: [{ items: ['125 ml water', '125 ml full cream milk', '100 g unsalted butter, cubed', '1 tsp caster sugar', '1/4 tsp fine salt', '150 g plain flour', '4 large eggs'] }],
        steps: [
          'Heat the oven to 200°C and line two trays.',
          'Bring the water, milk, butter, sugar and salt to the boil.',
          'Take off the heat, tip in all the flour and beat hard until it forms a ball. Stir over low heat for 1 to 2 minutes to dry it.',
          'Cool for 5 minutes, then beat in the eggs one at a time, until the paste is glossy and drops slowly from the spoon. You may not need all of the last egg.',
          'Pipe or spoon rounds about 4 cm across, well spaced. Smooth any peaks with a wet finger.',
          'Bake for 15 minutes, then turn down to 175°C for another 15 to 20 minutes, until puffed, golden and hollow sounding. Do not open the door early.',
          'Poke a small hole in the base of each to let the steam out, and cool on a rack.',
        ],
      },
      {
        title: 'Filling and sauce',
        groups: [
          { title: 'Cream', items: ['300 ml thickened cream', '2 tbsp icing sugar', '1 tsp vanilla extract'] },
          { title: 'Chocolate sauce', items: ['150 g dark chocolate, chopped', '150 ml thickened cream'] },
          { title: 'To finish', items: ['Icing sugar, to dust'] },
        ],
        steps: [
          'Whip the cream, icing sugar and vanilla to soft peaks. Pipe into the cooled puffs.',
          'Heat the second lot of cream until steaming, pour it over the chocolate, wait a minute and stir until smooth.',
          { text: 'Drizzle the sauce over the filled puffs and dust with icing sugar.', photo: 'finished' },
        ],
      },
    ],
  },
  {
    slug: 'vegetable-pasta',
    title: 'Vegetable pasta',
    chapter: 'mains',
    summary: 'Rigatoni in a tomato and vegetable sauce under a pile of cheese.',
    photos: [{ name: 'finished', alt: 'A bowl of rigatoni in tomato sauce with grated cheese', about: 'Rigatoni, sauce and a lot of cheese.' }],
    sections: [],
  },
  {
    slug: 'fried-chicken',
    title: 'Fried chicken',
    chapter: 'mains',
    summary: 'Crisp fried chicken, straight from the pot.',
    photos: [{ name: 'frying', alt: 'Chicken pieces frying in a wide pot, with two cooked pieces in a tray', about: 'Frying in batches.' }],
    sections: [],
  },
]


/** A step as plain text: the {braces} that mark its scalable amounts are dropped. */
export const stepText = (step: Step) => (typeof step === 'string' ? step : step.text).replace(/[{}]/g, '')

/** The recipe as one visitor asked to read it: their units, and the swap if they picked it. */
export function viewRecipe(r: Recipe, { units, swapped, scale = 1 }: { units: UnitSystem; swapped: boolean; scale?: number }): Recipe {
  const swap = swapped ? r.swap : undefined
  // A key for a braced line must include its braces.
  const replaced = (text: string) => swap?.replace[text] ?? text
  const line = (text: string) => convertText(scaleText(replaced(text), scale), units)
  const marked = (text: string) => convertText(scaleMarked(replaced(text), scale), units)
  return {
    ...r,
    makes: r.makes && line(r.makes),
    notes: [...(swap ? [swap.note] : []), ...(r.notes ?? [])].map(marked),
    sections: r.sections.map((s) => ({
      ...s,
      groups: s.groups.map((g) => ({ ...g, items: g.items.map(line) })),
      steps: s.steps.map((step) => (typeof step === 'string' ? marked(step) : { ...step, text: marked(step.text) })),
      notes: s.notes?.map(marked),
    })),
  }
}

/** Written down at all, even if only the ingredients. */
export const isWritten = (r: Recipe) => r.sections.length > 0

export const CHAPTERS: ChapterId[] = ['bakes', 'mains', 'sweets']

const byChapter = CHAPTERS.flatMap((c) => ALL.filter((r) => r.chapter === c))

/** Page order: chapter by chapter, then the dishes that are still coming soon. */
export const RECIPES: Recipe[] = [...byChapter.filter(isWritten), ...byChapter.filter((r) => !isWritten(r))]

export function recipeBySlug(slug: string): Recipe | undefined {
  return RECIPES.find((r) => r.slug === slug)
}

/** Has a method for every part, so it can be cooked from and described to search engines. */
export const isComplete = (r: Recipe) => isWritten(r) && r.sections.every((s) => s.steps.length > 0)

/** The contents page with no slug, else a recipe. Metric is the default, so it stays out of the address. */
export function recipeHref(
  slug = '',
  { units = 'metric', version, scale = 1, tin }: { units?: UnitSystem; version?: string; scale?: number; tin?: { size: string; shape?: string } } = {},
): string {
  const query = new URLSearchParams()
  if (units !== 'metric') query.set('units', units)
  if (version) query.set('version', version)
  // A tin sets the scale by itself, so only one of the two is ever written.
  if (tin) {
    query.set('tin', tin.size)
    if (tin.shape) query.set('shape', tin.shape)
  } else if (scale !== 1) query.set('scale', String(scale))
  const path = slug ? `/recipes/${slug}` : '/recipes'
  return query.size ? `${path}?${query}` : path
}

/** The shopping list page, with the visitor's units carried along like every other link. */
export const shoppingHref = (units: UnitSystem = 'metric') => (units === 'metric' ? '/recipes/shopping' : `/recipes/shopping?units=${units}`)

export function photoSrc(r: Recipe, p: Photo, thumb = false): string {
  return `/recipes/${r.slug}/${p.name}${thumb ? '-thumb' : ''}.webp`
}

export function photoSize(r: Recipe, p: Photo): { width: number; height: number } {
  const [width, height] = (sizes as unknown as Record<string, [number, number]>)[`${r.slug}/${p.name}`]
  return { width, height }
}

/** schema.org Recipe, for search engines. Only for complete recipes. */
export function recipeJsonLd(r: Recipe, base: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: r.title,
    description: r.summary,
    url: `${base}/recipes/${r.slug}`,
    image: r.photos.map((p) => base + photoSrc(r, p)),
    author: { '@type': 'Person', name: 'Ahmed Hussain' },
    ...(r.credit?.href ? { isBasedOn: r.credit.href } : {}),
    ...(r.makes ? { recipeYield: r.makes } : {}),
    ...(r.minutes ? { totalTime: `PT${r.minutes}M` } : {}),
    recipeIngredient: r.sections.flatMap((s) => s.groups.flatMap((g) => g.items)),
    recipeInstructions: r.sections.flatMap((s) => s.steps.map((step) => ({ '@type': 'HowToStep', text: stepText(step) }))),
  }
}
