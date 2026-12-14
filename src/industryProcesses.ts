// Alternate mill methods. The resulting goods use the same warehouse and trade IDs.
import { available, byName, recipes } from './industryCatalog'
import type { Recipe, Stock } from './industryCatalog'
export type Process = Recipe & { id: string; label: string; batch: number; unlock: string }
type Family = { label: string; unlock: string; batch: number; factor: number; extra: number; routes: string }
const families: Record<string, Family> = {
  kiln: {
    label: 'Kiln firing',
    unlock: 'Controlled Heat',
    batch: 2,
    factor: 1.15,
    extra: 1,
    routes:
      'Brick:Clay+Clay+Logs|Cut Stone:Rubble+Clay+Charcoal|Iron Ingot:Iron Ore+Iron Ore+Charcoal|Copper Ingot:Copper Ore+Copper Ore+Charcoal|Tin Ingot:Tin Ore+Tin Ore+Charcoal|Glass:Rubble+Rubble+Cinder|Pottery:Clay+Clay+Cinder|Firebrick:Clay+Brick+Charcoal|Censer:Clay+Flax+Cinder|Votive Lamp:Pottery+Flax+Charcoal',
  },
  water: {
    label: 'Water mill',
    unlock: 'Waterpower',
    batch: 2,
    factor: 1.3,
    extra: -1,
    routes:
      'Planks:Logs+Logs+Spring Water|Linen:Flax+Flax+Spring Water|Bread:Flour+Spring Water|Compost:Wild Grain+Wild Grain+Spring Water|Flour:Wild Grain+Wild Grain+Spring Water|Cord:Flax+Spring Water|Canvas:Flax+Linen+Spring Water|Pipe:Clay+Clay+Spring Water|Pulp:Logs+Spring Water|Dye:Flax+Flax+Spring Water',
  },
  foundry: {
    label: 'Alloy casting',
    unlock: 'Advanced Metallurgy',
    batch: 2,
    factor: 1.4,
    extra: 2,
    routes:
      'Bronze:Copper Ore+Copper Ore+Tin Ore|Iron Plate:Pig Iron+Charcoal|Gear:Pig Iron+Coal|Steel:Iron Ore+Iron Ore+Coke|Spring:Iron Ore+Steel|Fasteners:Iron Ore+Charcoal|Rivet:Iron Ingot+Coal|Steel Beam:Steel+Steel+Pig Iron|Bell:Bronze+Tin Ingot|Bearings:Iron Ingot+Copper Ingot',
  },
  press: {
    label: 'Press forming',
    unlock: 'Mechanical Assembly',
    batch: 3,
    factor: 1.6,
    extra: 3,
    routes:
      'Wheel:Planks+Planks+Planks|Slat:Planks+Planks|Roller:Planks+Cut Stone+Cut Stone|Crate:Planks+Planks+Linen|Pallet:Planks+Planks+Fasteners|Barrel:Planks+Planks+Bronze|Frame:Planks+Planks+Fasteners|Loom:Planks+Planks+Cord|Chute:Planks+Planks+Cord|Belt Strip:Canvas+Canvas+Planks',
  },
  chemistry: {
    label: 'Chemical process',
    unlock: 'Industrial Chemistry',
    batch: 2,
    factor: 1.25,
    extra: 2,
    routes:
      'Concrete:Rubble+Clay+Spring Water|Reagent:Salt+Lime|Elixir:Incense+Spring Water+Reagent|Distillate:Spring Water+Spring Water+Salt|Coolant:Spring Water+Spring Water+Lime|Filter:Charcoal+Flax|Incense:Flax+Charcoal+Reagent|Preserves:Fruit+Fruit+Salt|Lubricant:Crude Oil+Reagent|Resin:Heavy Oil+Lime',
  },
  mass: {
    label: 'Assembly line',
    unlock: 'Mass Production',
    batch: 3,
    factor: 1.8,
    extra: 3,
    routes:
      'Tools:Iron Plate+Iron Plate+Logs|Axle:Logs+Logs|Pump:Frame+Pipe+Valve|Motor:Coil+Coil+Bearings|Spare Parts:Iron Plate+Gear+Gear|Die:Steel+Iron Plate+Iron Plate|Valve:Pipe+Pipe+Steel|Piston:Iron Plate+Iron Plate+Pipe|Signal Lamp:Glass+Glass+Wire|Gripper:Spring+Slat+Slat',
  },
  salvage: {
    label: 'Reclaimed feedstock',
    unlock: 'Industrial Recycling',
    batch: 1,
    factor: 1.45,
    extra: -2,
    routes:
      'Iron Ingot:Scrap|Copper Ingot:Scrap+Salt|Tin Ingot:Scrap+Clay|Iron Plate:Scrap+Salvage|Fasteners:Scrap|Casting:Scrap+Cut Stone|Planks:Pulp+Flax|Linen:Recycled Sheet|Manifest:Recycled Sheet+Slat|Crate:Pulp+Recycled Sheet',
  },
  micro: {
    label: 'Precision etching',
    unlock: 'Microelectronics',
    batch: 2,
    factor: 1.15,
    extra: 3,
    routes:
      'Substrate:Silica+Glass|Etched Board:Silica+Wire+Wire|Circuits:Wafer+Fine Wire|Resistor:Silica+Charcoal|Capacitor:Wafer+Wire|Controller:Chip+Sensor|Processor:Chip+Chip+Fine Wire|Memory:Wafer+Circuits|Logic Gate:Etched Board+Fine Wire|Optical Bus:Silica+Glass+Lens',
  },
  composite: {
    label: 'Composite molding',
    unlock: 'Composite Materials',
    batch: 2,
    factor: 1.2,
    extra: 2,
    routes:
      'Drone Frame:Laminate+Fasteners|Synthetic Joint:Laminate+Bearings|Servo:Laminate+Coil+Sensor|Actuator:Carbon Mesh+Coil|Turbine:Carbon Mesh+Bearings+Steel|Girder:Smart Alloy+Steel|Insulator:Ceramic Matrix+Clay|Freight Car:Laminate+Wheel+Wheel|Stamped Case:Laminate+Carbon Mesh|Silo Kit:Ceramic Matrix+Planks',
  },
  quantum: {
    label: 'Crystal channeling',
    unlock: 'Quantum Computing',
    batch: 1,
    factor: 0.56,
    extra: 5,
    routes:
      'Sensor:Crystal+Fine Wire|Controller:Quantum Dust+Circuits|Autonomous Core:Entangled Pair+Circuits|Qubit:Crystal+Silica|Superconductor:Fine Wire+Quantum Dust|Cryostat:Glass+Quantum Dust|Memory:Qubit+Chip|Optical Brain:Qubit+Lens|Simulation:Qubit+Model|Quantum Core:Entangled Pair+Memory',
  },
  molecular: {
    label: 'Cell culture',
    unlock: 'Molecular Assembly',
    batch: 3,
    factor: 1.7,
    extra: 4,
    routes:
      'Fruit:Cell+Spring Water|Bread:Cell+Flour|Orchard Seed:Cell+Clay|Compost:Cell+Wild Grain|Living Wood:Cell+Logs+Logs|Living Stone:Cell+Rubble+Rubble|Healing Mist:Tissue+Spring Water|Cultured Feast:Tissue+Fruit+Salt|Synthetic Silk:Tissue+Fiber|Polymer:Cell+Resin|Aerogel:Cell+Silica',
  },
  compile: {
    label: 'Matter printing',
    unlock: 'Matter Compilation',
    batch: 2,
    factor: 0.9,
    extra: 8,
    routes:
      'Pump:Matter Lattice+Pipe|Motor:Matter Lattice+Coil|Processor:Matter Lattice+Chip|Autonomous Core:Matter Lattice+Processor|Matter Lattice:Matter Dust+Star Sand|Phase Glass:Matter Dust+Glass|Reality Anchor:Matter Lattice+Reality Shard|Stardust:Matter Dust+Star Sand|Time Thread:Blueprint Thread+Crystal|Gate Frame:Matter Lattice+Waystone|Star Engine:Matter Lattice+Radiant Cell',
  },
}
export const standard: Record<string, Process> = Object.fromEntries(
  recipes.map((r) => [r.name, { ...r, id: '', label: 'Standard', batch: 1, unlock: r.tech }]),
)
export const alternate: Process[] = Object.entries(families).flatMap(([id, f]) =>
  f.routes.split('|').map((entry) => {
    const [out, inputs] = entry.split(':'),
      base = byName[out]
    if (!base || base.raw) throw Error('Invalid mill product ' + out)
    const cost: Stock = {}
    for (const k of inputs.split('+')) {
      if (!Object.hasOwn(byName, k) || k === out) throw Error('Invalid input for ' + entry)
      cost[k] = (cost[k] || 0) + 1
    }
    return {
      ...base,
      id,
      unlock: f.unlock,
      label: f.label,
      batch: f.batch,
      draw: Math.max(1, base.draw + f.extra),
      seconds: Math.round(base.seconds * f.factor),
      cost,
    }
  }),
)
export const methods: Record<string, Process[]> = Object.fromEntries(
  recipes.map((r) => [r.name, [standard[r.name], ...alternate.filter((p) => p.name === r.name)]]),
)
export function processFor(c: { item: string; method?: string }) {
  return (c.method && methods[c.item]?.find((p) => p.id === c.method)) || standard[c.item]
}
export function requirement(tech: string[], p: Process): string {
  if (!available(tech, p.tech)) return p.tech
  if (!available(tech, p.unlock)) return p.unlock
  for (const k of Object.keys(p.cost)) if (!available(tech, byName[k].tech)) return byName[k].tech
  return ''
}
