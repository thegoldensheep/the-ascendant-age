// Each clause is output:inputs:buyer. Repeated inputs denote quantities.
// Every field is a stable save key. Keep display strings stable, migrate before renaming.
export const catalogueGroups: [string, string][] = [
  [
    'Founding',
    'Logs::wood|Rubble::stone|Spring Water::water|Wild Grain::food|Flax::culture|Clay::stone|Planks:Logs:wood|Cut Stone:Rubble:stone|Linen:Flax:culture|Bread:Wild Grain:food|Brick:Clay:stone|Offering:Linen+Bread:devotion',
  ],
  ['Mining', 'Copper Ore::iron|Iron Ore::iron|Coal::gold|Tin Ore::gold|Crystal::mana|Salt::food'],
  [
    'Smelting',
    'Charcoal:Logs:gold|Iron Ingot:Iron Ore:iron|Copper Ingot:Copper Ore:iron|Tin Ingot:Tin Ore:gold|Bronze:Tin Ingot+Copper Ingot:iron|Glass:Rubble+Charcoal:knowledge',
  ],
  [
    'Mechanical Transfer',
    'Axle:Planks:wood|Wheel:Planks+Axle:wood|Cord:Flax:gold|Pulley:Wheel+Cord:knowledge|Windlass:Pulley+Axle:gold|Crane:Windlass+Planks:stone',
  ],
  [
    'Conveyor Craft',
    'Canvas:Linen:gold|Slat:Planks:wood|Belt Strip:Canvas+Slat:wood|Roller:Slat+Cut Stone:stone|Chute:Slat+Slat:food|Counterweight:Canvas+Cut Stone:gold',
  ],
  [
    'Basic Manufacturing',
    'Iron Plate:Iron Ingot:iron|Gear:Iron Plate:iron|Tools:Iron Plate+Planks:gold|Wire:Copper Ingot:knowledge|Fasteners:Iron Ingot:iron|Ledger:Linen+Planks:knowledge',
  ],
  [
    'Controlled Heat',
    'Pottery:Clay:culture|Censer:Pottery+Flax:devotion|Cinder:Logs:gold|Coke:Coal+Cinder:iron|Firebrick:Brick+Cinder:stone|Votive Lamp:Censer+Cinder:devotion',
  ],

  [
    'Waterpower',
    'Waterwheel:Planks+Cut Stone:wood|Millstone:Cut Stone:stone|Sluice:Waterwheel+Planks:water|Flour:Wild Grain+Millstone:food|Mill Cloth:Flax+Waterwheel:culture|Water Clock:Spring Water+Pottery:knowledge',
  ],
  [
    'Precision Crafting',
    'Stylus:Cut Stone+Flax:knowledge|Compass:Stylus+Planks:knowledge|Lens:Glass+Stylus:mana|Bearings:Iron Plate+Gear:iron|Fine Wire:Wire+Stylus:gold|Astrolabe:Compass+Lens:knowledge',
  ],
  [
    'Advanced Metallurgy',
    'Pig Iron:Iron Ore+Logs:iron|Steel:Pig Iron+Charcoal:iron|Spring:Steel:gold|Steel Beam:Steel+Steel:iron|Rivet:Pig Iron:iron|Bell:Bronze+Rivet:devotion',
  ],
  [
    'Mechanical Assembly',
    'Frame:Planks+Brick:wood|Pump:Frame+Gear:water|Press:Frame+Cut Stone:gold|Flywheel:Frame+Bearings:iron|Loom:Frame+Flax:culture|Treadle:Loom+Slat:gold',
  ],
  [
    'Industrial Agriculture',
    'Compost:Wild Grain+Clay:food|Orchard Seed:Compost+Spring Water:food|Fruit:Orchard Seed:food|Preserves:Fruit+Pottery:food|Irrigator:Compost+Pump:water|Incense:Fruit+Flax:devotion',
  ],
  [
    'Warehousing',
    'Crate:Planks+Planks:wood|Barrel:Crate+Linen:water|Pallet:Crate+Planks:wood|Silo Kit:Crate+Brick:food|Manifest:Linen+Crate:knowledge|Bond:Manifest+Tools:gold',
  ],

  [
    'Steam Engineering',
    'Boiler:Brick+Cut Stone:stone|Steam:Spring Water+Boiler:water|Piston:Boiler+Iron Plate:iron|Governor:Piston+Gear:knowledge|Dynamo:Piston+Wire:gold|Steam Motor:Governor+Boiler:gold',
  ],
  [
    'Rail Transport',
    'Sleeper:Logs+Planks:wood|Track:Sleeper+Steel:iron|Switch:Track+Gear:iron|Freight Car:Track+Crate:gold|Signal Lamp:Sleeper+Glass:knowledge|Express Kit:Switch+Freight Car:gold',
  ],
  [
    'Fluid Systems',
    'Pipe:Clay+Cut Stone:stone|Coolant:Spring Water+Pipe:water|Valve:Pipe+Iron Ingot:iron|Hydraulic Ram:Valve+Coolant:gold|Filter:Pipe+Flax:water|Distillate:Filter+Spring Water:mana',
  ],
  [
    'Industrial Chemistry',
    'Lime:Rubble+Brick:stone|Concrete:Lime+Spring Water:stone|Dye:Flax+Lime:culture|Reagent:Lime+Clay:knowledge|Elixir:Reagent+Offering:devotion|Solvent:Reagent+Spring Water:water',
  ],
  [
    'Heavy Manufacturing',
    'Stone Mold:Cut Stone+Brick:stone|Casting:Stone Mold+Iron Ingot:iron|Girder:Casting+Steel:iron|Turbine:Girder+Pump:gold|Pile Driver:Stone Mold+Frame:stone|Freight Lift:Casting+Crate:gold',
  ],
  [
    'Mass Production',
    'Pattern:Linen+Brick:knowledge|Jig:Pattern+Planks:gold|Spare Parts:Jig+Gear:iron|Die:Jig+Iron Plate:iron|Stamped Case:Die+Steel:gold|Printing Plate:Pattern+Bronze:culture',
  ],

  [
    'Electrical Engineering',
    'Insulator:Brick+Linen:knowledge|Coil:Insulator+Wire:iron|Motor:Coil+Gear:gold|Battery:Coil+Salt:mana|Relay:Insulator+Iron Plate:knowledge|Alternator:Motor+Coil:gold',
  ],
  [
    'Circuitry',
    'Substrate:Clay+Cut Stone:stone|Etched Board:Substrate+Wire:knowledge|Circuits:Etched Board+Wire:knowledge|Resistor:Substrate+Coal:gold|Capacitor:Resistor+Wire:mana|Controller:Circuits+Capacitor:gold',
  ],
  [
    'Petroleum Processing',
    'Crude Oil::gold|Heavy Oil:Crude Oil+Crude Oil:gold|Lubricant:Heavy Oil:iron|Resin:Crude Oil+Clay:wood|Polymer:Resin+Spring Water:stone|Synthetic Silk:Polymer+Flax:culture',
  ],
  [
    'Programmable Control',
    'Punch Card:Linen+Cut Stone:knowledge|Program:Punch Card+Punch Card:knowledge|Sensor:Program+Wire:mana|Regulator:Sensor+Circuits:gold|Logic Gate:Program+Circuits:knowledge|Sequencer:Logic Gate+Sensor:culture',
  ],
  [
    'Robotics',
    'Gripper:Planks+Linen:wood|Actuator:Gripper+Motor:iron|Servo:Actuator+Sensor:gold|Courier:Servo+Gripper:gold|Drone Frame:Gripper+Steel:iron|Repair Drone:Drone Frame+Servo:devotion',
  ],
  [
    'Industrial Recycling',
    'Salvage:Brick+Rubble:stone|Scrap:Salvage+Iron Ore:iron|Pulp:Salvage+Logs:wood|Recycled Sheet:Pulp+Flax:culture|Reclaimed Water:Salvage+Spring Water:water|Catalyst:Reclaimed Water+Scrap:mana',
  ],

  [
    'Microelectronics',
    'Silica:Cut Stone+Spring Water:knowledge|Wafer:Silica+Clay:knowledge|Chip:Wafer+Wire:gold|Processor:Chip+Circuits:knowledge|Memory:Chip+Chip:mana|Optical Bus:Wafer+Lens:culture',
  ],
  [
    'Advanced Robotics',
    'Flexor:Linen+Clay:wood|Synthetic Joint:Flexor+Gear:iron|Dexterous Hand:Synthetic Joint+Servo:gold|Autonomous Core:Processor+Memory:knowledge|Surveyor:Autonomous Core+Dexterous Hand:gold|Caretaker:Autonomous Core+Flexor:devotion',
  ],
  [
    'Composite Materials',
    'Fiber:Flax+Planks:wood|Carbon Mesh:Fiber+Charcoal:stone|Laminate:Fiber+Resin:wood|Ceramic Matrix:Fiber+Brick:stone|Aerogel:Ceramic Matrix+Glass:mana|Smart Alloy:Laminate+Steel:iron',
  ],
  [
    'Quantum Computing',
    'Quantum Dust:Clay+Spring Water:mana|Qubit:Quantum Dust+Crystal:knowledge|Entangled Pair:Qubit+Qubit:mana|Quantum Core:Entangled Pair+Processor:knowledge|Cryostat:Quantum Dust+Coolant:water|Superconductor:Cryostat+Wire:iron',
  ],
  [
    'Exotic Extraction',
    'Star Sand::mana|Sky Salt::water|Void Gem:Star Sand+Sky Salt:devotion|Flux:Sky Salt+Spring Water:mana|Stardust:Star Sand+Flux:knowledge|Sun Gold:Void Gem+Star Sand:gold',
  ],
  [
    'Autonomous Production',
    'Model:Brick+Bread:knowledge|Simulation:Model+Model:knowledge|Planner:Simulation+Program:culture|Optical Brain:Planner+Lens:mana|Constructor:Optical Brain+Autonomous Core:gold|Seed Factory:Constructor+Model:iron',
  ],

  [
    'Matter Compilation',
    'Matter Dust:Rubble+Spring Water:stone|Matter Lattice:Matter Dust+Matter Dust:iron|Blueprint Thread:Matter Lattice+Flax:knowledge|Pattern Cube:Matter Lattice+Brick:gold|Atom Ink:Matter Dust+Linen:culture|World Seed:Pattern Cube+Atom Ink:devotion',
  ],
  [
    'Molecular Assembly',
    'Cell:Flax+Wild Grain:food|Tissue:Cell+Cell:food|Cultured Feast:Tissue+Bread:food|Living Wood:Tissue+Logs:wood|Living Stone:Tissue+Clay:stone|Healing Mist:Cell+Spring Water:water',
  ],
  [
    'Infinite Logistics',
    'Waystone:Cut Stone+Linen:stone|Warp Key:Waystone+Offering:devotion|Folded Space:Warp Key+Waystone:mana|Gate Frame:Folded Space+Frame:iron|Portal:Gate Frame+Warp Key:gold|Infinite Cache:Portal+Crate:gold',
  ],
  [
    'Stellar Energy',
    'Sunseed:Spring Water+Brick:mana|Radiant Cell:Sunseed+Sunseed:gold|Star Mirror:Sunseed+Glass:culture|Plasma:Radiant Cell+Spring Water:water|Star Engine:Plasma+Motor:iron|Orbital Choir:Star Mirror+Offering:devotion',
  ],
  [
    'Reality Engineering',
    'Reality Shard:Offering+Cut Stone:mana|Phase Glass:Reality Shard+Clay:knowledge|Time Thread:Reality Shard+Flax:devotion|Reality Anchor:Phase Glass+Time Thread:mana|Chronicle:Time Thread+Linen:culture|Horizon:Reality Anchor+Chronicle:gold',
  ],
  [
    'Industrial Ascension',
    'Keystone:Brick+Offering:devotion|Crown Mold:Keystone+Cut Stone:stone|Sky Palace:Crown Mold+Planks:wood|Throne:Sky Palace+Keystone:culture|Celestial Crown:Throne+Crown Mold:gold|Ascendant Seal:Celestial Crown+Reality Anchor:knowledge',
  ],
]
export type Stock = Record<string, number>
export type Recipe = {
  name: string
  tech: string
  age: number
  cost: Stock
  seconds: number
  draw: number
  buyer: string
  value: number
  lot: number
  raw: boolean
  fluid: boolean
}
export const recipes: Recipe[] = catalogueGroups.flatMap(([tech, line], index) => {
  const age = Math.max(1, Math.ceil(index / 6))
  return line.split('|').map((clause, i) => {
    const [name, ingredients, buyer] = clause.split(':')
    const cost: Stock = {}
    if (ingredients) for (const item of ingredients.split('+')) cost[item] = (cost[item] || 0) + 1
    const raw = !ingredients
    const fluid = [
      'Spring Water',
      'Steam',
      'Coolant',
      'Distillate',
      'Solvent',
      'Crude Oil',
      'Heavy Oil',
      'Lubricant',
      'Reclaimed Water',
      'Flux',
      'Plasma',
      'Healing Mist',
    ].includes(name)
    const seconds = raw ? 6 : 9 + age + Math.min(5, i)
    const draw = raw ? 1 : 1 + age
    const value = raw ? 1 : age + (index > 0 ? Math.floor(i / 2) : 0)
    return { name, tech, age, cost, seconds, draw, buyer, value, lot: raw ? 4 : 1, raw, fluid }
  })
})
export const byName: Record<string, Recipe> = Object.fromEntries(recipes.map((r) => [r.name, r]))
export const stockText = (cost: Stock) =>
  Object.entries(cost)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => n + ' ' + k)
    .join(' · ')
export const available = (tech: string[], t: string) => t === 'Founding' || tech.includes(t)

export function validateCatalogue() {
  const seen = new Set<string>()
  for (const r of recipes) {
    if (!r.name || seen.has(r.name) || r.seconds <= 0 || r.value <= 0 || r.draw <= 0)
      throw Error('Invalid item ' + r.name)
    if (
      ![
        'food',
        'gold',
        'stone',
        'wood',
        'water',
        'iron',
        'mana',
        'culture',
        'knowledge',
        'devotion',
      ].includes(r.buyer)
    )
      throw Error('Unknown buyer ' + r.buyer)
    for (const [name, n] of Object.entries(r.cost)) {
      if (!seen.has(name) || n <= 0) throw Error('Unreachable recipe ' + r.name + ' via ' + name)
    }
    seen.add(r.name)
  }
}
validateCatalogue()
