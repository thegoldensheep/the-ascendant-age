# Industry · Factory floor and economy

Each owned city has its own 32 × 32 factory and power grid. All depots deliver to one imperial warehouse. **Stock** lists factory goods. **Treasury** shows the resources the empire can spend. A depot stores goods and the player chooses when to trade them. Robotics later allows both automatic sales above a chosen reserve and dedicated exchange buildings.

## A first shift

Open **Industry → Floor**. Aurelia begins with a working plank yard. The extractor sends a log to a belt after six seconds. At second seven the log arrives in the mill's input bin. Work starts at second eight. The first plank finishes at second 22, reaches the depot at 23 and enters Stock at 24. A steady mill produces four planks a minute. The extractor can cut ten logs per minute, so expect the upstream belt to fill. A full belt here means spare capacity.

Drag the chart to pan. Tap a cell to see its status, current job, held cargo and controls. The arrows show where goods exit. A gold dot means there is cargo. A red rim means a blocked or missing output. The two numbers in the footer are the selected column and row, starting at one. Zoom centers on the selection. The crosshair returns to the middle of the city.

* Tap **Plans → Place layout** beside the bakery, then tap a clear plot a few rows above or below the plank yard. The preview shows the complete footprint and price. Rotate it if necessary, then press **Place**. Trade the bread in **Stock** to support population and the army.
* The **Shrine offerings** layout joins linen and bread in a mill and feeds the result to a depot. Trade the offerings for devotion. If added beside the starter yard, the two lines draw 11 from a grid that supplies 10. Add a windmill or pause selected equipment.
* For a custom line use **Build**, select the device and item, tap an unoccupied cell, turn the output and confirm. The **Belt** shortcut asks for the first and last belt cells. Repeating the first cell creates a single piece. Rotation changes the final outlet and chooses which leg turns first.
* Tap an existing machine to copy its settings. **Plans → Copy area** saves a rectangle selected by opposite corners. Twenty personal designs can be kept in a game. The seven supplied plans do not use this allowance. Undo reclaims the last still-recorded placement in that city, leaving replacement machines intact. Undo never rewinds the clock.
* Under **Recipes**, expand a row to choose manual work or place the matching extractor or mill. Follow an ingredient button to find its source. Search by item, input, technology or buyer and choose **All** to see unreached branches. The manual queue accepts ten orders and reserves inputs immediately. Cancel an order to return its materials. Manual work uses warehouse stock at the listed base duration.

## Power, production and routing

Each simulated second finishes the leading manual order if due and resolves incoming trains. Next, each city refuels steam plants, measures demand, operates unpaused buildings, freezes which outputs have items and advances each eligible output at most one step. Finally freight yards dispatch, automatic warehouse sales settle and the rolling 60-second report updates. Empty recipes never count toward industrial victory. Only completed mill jobs increase the cumulative output. The first successful ascension needs 3,000 industrial goods for the Infinite Engine or 1,200 for the Heart of Aevora in addition to their other requirements.

All cities start with 10 local power. An extractor needs 1 and a mill draws 1 plus the age of its recipe, even if waiting for input. Belts and stock handling need no power. A windmill adds 5, a waterwheel 12, a steam plant 28 for one timber per operating minute, a solar array 36 doubled during Skytide, and a star engine 160. A generator powers its entire city. For each active job, advance work by the following amount each second. A standard job produces one item. An alternate method produces its listed batch size. The next job can begin on the following second.

    throughput factor = min(1, supply / demand)
    work increment = throughput factor × (1 + min(0.80, 0.08 × workshop levels) + magic industry bonus)

The empire's workshop levels boost every city. Machine inputs hold up to six of each ingredient. A job begins only if every ingredient is present and the entire result will fit in three output slots. Machines reserve the whole recipe together. Changing a product or dismantling the machine returns held ingredients, unfinished jobs and remaining cargo to stock. Purchased buildings also refund their construction price. Free starting equipment has no cash value.

| Device | Network rule |
| --- | --- |
| Extractor, mill | Output into the adjacent cell in the arrow direction. Inputs may arrive from any side. |
| Belt | One item per cell and at most one outward movement per second. |
| Pipe | Carries only tagged fluids. Four units fit in a cell. |
| Splitter | Rotate between straight, right and left. Skip full destinations. |
| Sorter | The selected item travels straight. Everything else turns right. |
| Tunnel | Jump directly to the third cell ahead, bypassing the two intervening plots. |
| Depot, hopper | A depot deposits arrivals in stock. A hopper withdraws the named item when its output is free. |
| Freight yard, terminal | Match one of nine line numbers across cities. A yard holds eight, dispatching at capacity or every twelfth game second. Terminals have sixteen reserved and occupied spaces and alternate by availability. |
| Exchange | Convert deliveries into treasury resources. Hold incomplete lots until more stock arrives. |

Rail travel takes two seconds plus one per four local grid steps, rounded up, or twelve seconds between cities. When the receiving terminal disappears or gets replaced, consignments already dispatched return to the warehouse at arrival. A paused terminal keeps its reserved cargo. Programmable Control lets a building suspend activity when stock of a chosen item reaches its limit and restart below it. Robotics can trade all complete lots above a warehouse reserve.

## Automation and dispatch

Open **Industry → Rules**, pick a building and set one to four conditions. **All match** requires every condition. **Any match** requires one. The preview updates with live values even before Programmable Control is researched. Saving requires that technology. A gray diamond on the floor means false, a green one means true. Copying or rotating a plan preserves conditions and turns any controlled outlet relative to its normal direction.

Inputs include warehouse quantities, treasury reserves, seconds within a repeating timer, Skytide or Groundtide, elapsed whole minutes, current age, goods produced over the previous minute, magic, held seats, local cargo, local ingredient quantities and units in transit on a selected rail line. Arcane measurements include essence, instability, congregations, remaining rift seconds and completed rituals. Numeric comparisons use whole units. Timers count from zero through one less than the cycle length and share the simulation clock.

Each building can run only when its rule matches or pause while it matches. A rule holds work and outgoing transfers while leaving room for incoming goods. A manual pause and the simple stock cutoff take priority and close incoming ports. Other available actions depend on equipment.

* Aim a belt at a depot, with a mill to its right. Pick **Divert right** when warehouse Planks ≥ 20 and Arcana instability < 30. The belt supplies the depot by default. Once both tests succeed, it feeds the mill. A blocked outlet retains cargo.
* For an extractor, choose **Overdrive** while Skytide is active. Work advances 50% faster and draw doubles. Paired with a solar array, this takes advantage of the same tide's generation increase.
* For a freight yard, choose **Dispatch without waiting** while cargo ≥ 3 or treasury food < 20. Smaller loads can still leave on the usual timetable. The yard inspector also lets you dispatch manually. Both options respect available terminal space, holds and travel time.
* With Robotics, choose **Trade arrivals** on a depot while the treasury needs the corresponding resource. Other deliveries enter stock. The machine retains incomplete trade lots until enough material arrives during another trading interval.

Every rule samples its inputs once after incoming shipments and before city production. The rule editor shows a live preview of the next decision. Saved machines without a rule continue normal operation.

## Simulation boundaries and verification

This model uses adjacent machine handoffs, renewable extraction, direct rail links, citywide electricity, typed fluid packets and condition-based machine controls. Separate track construction, track signals, fluid pressure, circuit arithmetic, pollution, ore exhaustion, terrain-specific factory deposits and worker travel for construction remain outside this model. Blueprint placement checks all plots and resources together. Missing materials prevent the entire placement.

Run `npm test -- src/industry.test.ts src/progressRuns.test.ts` for production and campaign checks. The factory scenarios cover one-hop transfers, full outputs, two-input consumption, changing recipes, power, automatic exchange, undo, in-flight saves and destroyed terminals. The production benchmark places eight working lines, adds three workshop levels and verifies 3,000 goods by 90 simulated minutes. Its starting construction budget is a test fixture. The separate campaign runs use public commands and unchanged starting resources.

## Item and recipe register

The source of truth is `src/industryCatalog.ts`. Display names identify the items in saved games. The following table uses one output per job. An empty input means harvesting. The trade column shows the treasury yield of a complete sale. Base times apply at full power before workshop and faith bonuses. The 12 founding recipes are available immediately. Each of the 36 industrial technologies adds six standard recipes. There are 228 products and 350 production routes in total. Advanced recipes can require items from other research branches.

### Founding

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Logs | — | 6 | 1 | 4 → 1 timber |
| Rubble | — | 6 | 1 | 4 → 1 stone |
| Spring Water (fluid) | — | 6 | 1 | 4 → 1 water |
| Wild Grain | — | 6 | 1 | 4 → 1 food |
| Flax | — | 6 | 1 | 4 → 1 culture |
| Clay | — | 6 | 1 | 4 → 1 stone |
| Planks | 1 Logs | 15 | 2 | 1 → 1 timber |
| Cut Stone | 1 Rubble | 15 | 2 | 1 → 1 stone |
| Linen | 1 Flax | 15 | 2 | 1 → 1 culture |
| Bread | 1 Wild Grain | 15 | 2 | 1 → 1 food |
| Brick | 1 Clay | 15 | 2 | 1 → 1 stone |
| Offering | 1 Linen · 1 Bread | 15 | 2 | 1 → 1 devotion |

### Age 1 · Mining

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Copper Ore | — | 6 | 1 | 4 → 1 iron |
| Iron Ore | — | 6 | 1 | 4 → 1 iron |
| Coal | — | 6 | 1 | 4 → 1 gold |
| Tin Ore | — | 6 | 1 | 4 → 1 gold |
| Crystal | — | 6 | 1 | 4 → 1 mana |
| Salt | — | 6 | 1 | 4 → 1 food |

### Age 1 · Smelting

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Charcoal | 1 Logs | 10 | 2 | 1 → 1 gold |
| Iron Ingot | 1 Iron Ore | 11 | 2 | 1 → 1 iron |
| Copper Ingot | 1 Copper Ore | 12 | 2 | 1 → 2 iron |
| Tin Ingot | 1 Tin Ore | 13 | 2 | 1 → 2 gold |
| Bronze | 1 Tin Ingot · 1 Copper Ingot | 14 | 2 | 1 → 3 iron |
| Glass | 1 Rubble · 1 Charcoal | 15 | 2 | 1 → 3 knowledge |

### Age 1 · Mechanical Transfer

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Axle | 1 Planks | 10 | 2 | 1 → 1 timber |
| Wheel | 1 Planks · 1 Axle | 11 | 2 | 1 → 1 timber |
| Cord | 1 Flax | 12 | 2 | 1 → 2 gold |
| Pulley | 1 Wheel · 1 Cord | 13 | 2 | 1 → 2 knowledge |
| Windlass | 1 Pulley · 1 Axle | 14 | 2 | 1 → 3 gold |
| Crane | 1 Windlass · 1 Planks | 15 | 2 | 1 → 3 stone |

### Age 1 · Conveyor Craft

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Canvas | 1 Linen | 10 | 2 | 1 → 1 gold |
| Slat | 1 Planks | 11 | 2 | 1 → 1 timber |
| Belt Strip | 1 Canvas · 1 Slat | 12 | 2 | 1 → 2 timber |
| Roller | 1 Slat · 1 Cut Stone | 13 | 2 | 1 → 2 stone |
| Chute | 2 Slat | 14 | 2 | 1 → 3 food |
| Counterweight | 1 Canvas · 1 Cut Stone | 15 | 2 | 1 → 3 gold |

### Age 1 · Basic Manufacturing

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Iron Plate | 1 Iron Ingot | 10 | 2 | 1 → 1 iron |
| Gear | 1 Iron Plate | 11 | 2 | 1 → 1 iron |
| Tools | 1 Iron Plate · 1 Planks | 12 | 2 | 1 → 2 gold |
| Wire | 1 Copper Ingot | 13 | 2 | 1 → 2 knowledge |
| Fasteners | 1 Iron Ingot | 14 | 2 | 1 → 3 iron |
| Ledger | 1 Linen · 1 Planks | 15 | 2 | 1 → 3 knowledge |

### Age 1 · Controlled Heat

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Pottery | 1 Clay | 10 | 2 | 1 → 1 culture |
| Censer | 1 Pottery · 1 Flax | 11 | 2 | 1 → 1 devotion |
| Cinder | 1 Logs | 12 | 2 | 1 → 2 gold |
| Coke | 1 Coal · 1 Cinder | 13 | 2 | 1 → 2 iron |
| Firebrick | 1 Brick · 1 Cinder | 14 | 2 | 1 → 3 stone |
| Votive Lamp | 1 Censer · 1 Cinder | 15 | 2 | 1 → 3 devotion |

### Age 2 · Waterpower

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Waterwheel | 1 Planks · 1 Cut Stone | 11 | 3 | 1 → 2 timber |
| Millstone | 1 Cut Stone | 12 | 3 | 1 → 2 stone |
| Sluice | 1 Waterwheel · 1 Planks | 13 | 3 | 1 → 3 water |
| Flour | 1 Wild Grain · 1 Millstone | 14 | 3 | 1 → 3 food |
| Mill Cloth | 1 Flax · 1 Waterwheel | 15 | 3 | 1 → 4 culture |
| Water Clock | 1 Spring Water · 1 Pottery | 16 | 3 | 1 → 4 knowledge |

### Age 2 · Precision Crafting

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Stylus | 1 Cut Stone · 1 Flax | 11 | 3 | 1 → 2 knowledge |
| Compass | 1 Stylus · 1 Planks | 12 | 3 | 1 → 2 knowledge |
| Lens | 1 Glass · 1 Stylus | 13 | 3 | 1 → 3 mana |
| Bearings | 1 Iron Plate · 1 Gear | 14 | 3 | 1 → 3 iron |
| Fine Wire | 1 Wire · 1 Stylus | 15 | 3 | 1 → 4 gold |
| Astrolabe | 1 Compass · 1 Lens | 16 | 3 | 1 → 4 knowledge |

### Age 2 · Advanced Metallurgy

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Pig Iron | 1 Iron Ore · 1 Logs | 11 | 3 | 1 → 2 iron |
| Steel | 1 Pig Iron · 1 Charcoal | 12 | 3 | 1 → 2 iron |
| Spring | 1 Steel | 13 | 3 | 1 → 3 gold |
| Steel Beam | 2 Steel | 14 | 3 | 1 → 3 iron |
| Rivet | 1 Pig Iron | 15 | 3 | 1 → 4 iron |
| Bell | 1 Bronze · 1 Rivet | 16 | 3 | 1 → 4 devotion |

### Age 2 · Mechanical Assembly

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Frame | 1 Planks · 1 Brick | 11 | 3 | 1 → 2 timber |
| Pump | 1 Frame · 1 Gear | 12 | 3 | 1 → 2 water |
| Press | 1 Frame · 1 Cut Stone | 13 | 3 | 1 → 3 gold |
| Flywheel | 1 Frame · 1 Bearings | 14 | 3 | 1 → 3 iron |
| Loom | 1 Frame · 1 Flax | 15 | 3 | 1 → 4 culture |
| Treadle | 1 Loom · 1 Slat | 16 | 3 | 1 → 4 gold |

### Age 2 · Industrial Agriculture

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Compost | 1 Wild Grain · 1 Clay | 11 | 3 | 1 → 2 food |
| Orchard Seed | 1 Compost · 1 Spring Water | 12 | 3 | 1 → 2 food |
| Fruit | 1 Orchard Seed | 13 | 3 | 1 → 3 food |
| Preserves | 1 Fruit · 1 Pottery | 14 | 3 | 1 → 3 food |
| Irrigator | 1 Compost · 1 Pump | 15 | 3 | 1 → 4 water |
| Incense | 1 Fruit · 1 Flax | 16 | 3 | 1 → 4 devotion |

### Age 2 · Warehousing

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Crate | 2 Planks | 11 | 3 | 1 → 2 timber |
| Barrel | 1 Crate · 1 Linen | 12 | 3 | 1 → 2 water |
| Pallet | 1 Crate · 1 Planks | 13 | 3 | 1 → 3 timber |
| Silo Kit | 1 Crate · 1 Brick | 14 | 3 | 1 → 3 food |
| Manifest | 1 Linen · 1 Crate | 15 | 3 | 1 → 4 knowledge |
| Bond | 1 Manifest · 1 Tools | 16 | 3 | 1 → 4 gold |

### Age 3 · Steam Engineering

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Boiler | 1 Brick · 1 Cut Stone | 12 | 4 | 1 → 3 stone |
| Steam (fluid) | 1 Spring Water · 1 Boiler | 13 | 4 | 1 → 3 water |
| Piston | 1 Boiler · 1 Iron Plate | 14 | 4 | 1 → 4 iron |
| Governor | 1 Piston · 1 Gear | 15 | 4 | 1 → 4 knowledge |
| Dynamo | 1 Piston · 1 Wire | 16 | 4 | 1 → 5 gold |
| Steam Motor | 1 Governor · 1 Boiler | 17 | 4 | 1 → 5 gold |

### Age 3 · Rail Transport

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Sleeper | 1 Logs · 1 Planks | 12 | 4 | 1 → 3 timber |
| Track | 1 Sleeper · 1 Steel | 13 | 4 | 1 → 3 iron |
| Switch | 1 Track · 1 Gear | 14 | 4 | 1 → 4 iron |
| Freight Car | 1 Track · 1 Crate | 15 | 4 | 1 → 4 gold |
| Signal Lamp | 1 Sleeper · 1 Glass | 16 | 4 | 1 → 5 knowledge |
| Express Kit | 1 Switch · 1 Freight Car | 17 | 4 | 1 → 5 gold |

### Age 3 · Fluid Systems

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Pipe | 1 Clay · 1 Cut Stone | 12 | 4 | 1 → 3 stone |
| Coolant (fluid) | 1 Spring Water · 1 Pipe | 13 | 4 | 1 → 3 water |
| Valve | 1 Pipe · 1 Iron Ingot | 14 | 4 | 1 → 4 iron |
| Hydraulic Ram | 1 Valve · 1 Coolant | 15 | 4 | 1 → 4 gold |
| Filter | 1 Pipe · 1 Flax | 16 | 4 | 1 → 5 water |
| Distillate (fluid) | 1 Filter · 1 Spring Water | 17 | 4 | 1 → 5 mana |

### Age 3 · Industrial Chemistry

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Lime | 1 Rubble · 1 Brick | 12 | 4 | 1 → 3 stone |
| Concrete | 1 Lime · 1 Spring Water | 13 | 4 | 1 → 3 stone |
| Dye | 1 Flax · 1 Lime | 14 | 4 | 1 → 4 culture |
| Reagent | 1 Lime · 1 Clay | 15 | 4 | 1 → 4 knowledge |
| Elixir | 1 Reagent · 1 Offering | 16 | 4 | 1 → 5 devotion |
| Solvent (fluid) | 1 Reagent · 1 Spring Water | 17 | 4 | 1 → 5 water |

### Age 3 · Heavy Manufacturing

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Stone Mold | 1 Cut Stone · 1 Brick | 12 | 4 | 1 → 3 stone |
| Casting | 1 Stone Mold · 1 Iron Ingot | 13 | 4 | 1 → 3 iron |
| Girder | 1 Casting · 1 Steel | 14 | 4 | 1 → 4 iron |
| Turbine | 1 Girder · 1 Pump | 15 | 4 | 1 → 4 gold |
| Pile Driver | 1 Stone Mold · 1 Frame | 16 | 4 | 1 → 5 stone |
| Freight Lift | 1 Casting · 1 Crate | 17 | 4 | 1 → 5 gold |

### Age 3 · Mass Production

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Pattern | 1 Linen · 1 Brick | 12 | 4 | 1 → 3 knowledge |
| Jig | 1 Pattern · 1 Planks | 13 | 4 | 1 → 3 gold |
| Spare Parts | 1 Jig · 1 Gear | 14 | 4 | 1 → 4 iron |
| Die | 1 Jig · 1 Iron Plate | 15 | 4 | 1 → 4 iron |
| Stamped Case | 1 Die · 1 Steel | 16 | 4 | 1 → 5 gold |
| Printing Plate | 1 Pattern · 1 Bronze | 17 | 4 | 1 → 5 culture |

### Age 4 · Electrical Engineering

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Insulator | 1 Brick · 1 Linen | 13 | 5 | 1 → 4 knowledge |
| Coil | 1 Insulator · 1 Wire | 14 | 5 | 1 → 4 iron |
| Motor | 1 Coil · 1 Gear | 15 | 5 | 1 → 5 gold |
| Battery | 1 Coil · 1 Salt | 16 | 5 | 1 → 5 mana |
| Relay | 1 Insulator · 1 Iron Plate | 17 | 5 | 1 → 6 knowledge |
| Alternator | 1 Motor · 1 Coil | 18 | 5 | 1 → 6 gold |

### Age 4 · Circuitry

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Substrate | 1 Clay · 1 Cut Stone | 13 | 5 | 1 → 4 stone |
| Etched Board | 1 Substrate · 1 Wire | 14 | 5 | 1 → 4 knowledge |
| Circuits | 1 Etched Board · 1 Wire | 15 | 5 | 1 → 5 knowledge |
| Resistor | 1 Substrate · 1 Coal | 16 | 5 | 1 → 5 gold |
| Capacitor | 1 Resistor · 1 Wire | 17 | 5 | 1 → 6 mana |
| Controller | 1 Circuits · 1 Capacitor | 18 | 5 | 1 → 6 gold |

### Age 4 · Petroleum Processing

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Crude Oil (fluid) | — | 6 | 1 | 4 → 1 gold |
| Heavy Oil (fluid) | 2 Crude Oil | 14 | 5 | 1 → 4 gold |
| Lubricant (fluid) | 1 Heavy Oil | 15 | 5 | 1 → 5 iron |
| Resin | 1 Crude Oil · 1 Clay | 16 | 5 | 1 → 5 timber |
| Polymer | 1 Resin · 1 Spring Water | 17 | 5 | 1 → 6 stone |
| Synthetic Silk | 1 Polymer · 1 Flax | 18 | 5 | 1 → 6 culture |

### Age 4 · Programmable Control

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Punch Card | 1 Linen · 1 Cut Stone | 13 | 5 | 1 → 4 knowledge |
| Program | 2 Punch Card | 14 | 5 | 1 → 4 knowledge |
| Sensor | 1 Program · 1 Wire | 15 | 5 | 1 → 5 mana |
| Regulator | 1 Sensor · 1 Circuits | 16 | 5 | 1 → 5 gold |
| Logic Gate | 1 Program · 1 Circuits | 17 | 5 | 1 → 6 knowledge |
| Sequencer | 1 Logic Gate · 1 Sensor | 18 | 5 | 1 → 6 culture |

### Age 4 · Robotics

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Gripper | 1 Planks · 1 Linen | 13 | 5 | 1 → 4 timber |
| Actuator | 1 Gripper · 1 Motor | 14 | 5 | 1 → 4 iron |
| Servo | 1 Actuator · 1 Sensor | 15 | 5 | 1 → 5 gold |
| Courier | 1 Servo · 1 Gripper | 16 | 5 | 1 → 5 gold |
| Drone Frame | 1 Gripper · 1 Steel | 17 | 5 | 1 → 6 iron |
| Repair Drone | 1 Drone Frame · 1 Servo | 18 | 5 | 1 → 6 devotion |

### Age 4 · Industrial Recycling

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Salvage | 1 Brick · 1 Rubble | 13 | 5 | 1 → 4 stone |
| Scrap | 1 Salvage · 1 Iron Ore | 14 | 5 | 1 → 4 iron |
| Pulp | 1 Salvage · 1 Logs | 15 | 5 | 1 → 5 timber |
| Recycled Sheet | 1 Pulp · 1 Flax | 16 | 5 | 1 → 5 culture |
| Reclaimed Water (fluid) | 1 Salvage · 1 Spring Water | 17 | 5 | 1 → 6 water |
| Catalyst | 1 Reclaimed Water · 1 Scrap | 18 | 5 | 1 → 6 mana |

### Age 5 · Microelectronics

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Silica | 1 Cut Stone · 1 Spring Water | 14 | 6 | 1 → 5 knowledge |
| Wafer | 1 Silica · 1 Clay | 15 | 6 | 1 → 5 knowledge |
| Chip | 1 Wafer · 1 Wire | 16 | 6 | 1 → 6 gold |
| Processor | 1 Chip · 1 Circuits | 17 | 6 | 1 → 6 knowledge |
| Memory | 2 Chip | 18 | 6 | 1 → 7 mana |
| Optical Bus | 1 Wafer · 1 Lens | 19 | 6 | 1 → 7 culture |

### Age 5 · Advanced Robotics

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Flexor | 1 Linen · 1 Clay | 14 | 6 | 1 → 5 timber |
| Synthetic Joint | 1 Flexor · 1 Gear | 15 | 6 | 1 → 5 iron |
| Dexterous Hand | 1 Synthetic Joint · 1 Servo | 16 | 6 | 1 → 6 gold |
| Autonomous Core | 1 Processor · 1 Memory | 17 | 6 | 1 → 6 knowledge |
| Surveyor | 1 Autonomous Core · 1 Dexterous Hand | 18 | 6 | 1 → 7 gold |
| Caretaker | 1 Autonomous Core · 1 Flexor | 19 | 6 | 1 → 7 devotion |

### Age 5 · Composite Materials

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Fiber | 1 Flax · 1 Planks | 14 | 6 | 1 → 5 timber |
| Carbon Mesh | 1 Fiber · 1 Charcoal | 15 | 6 | 1 → 5 stone |
| Laminate | 1 Fiber · 1 Resin | 16 | 6 | 1 → 6 timber |
| Ceramic Matrix | 1 Fiber · 1 Brick | 17 | 6 | 1 → 6 stone |
| Aerogel | 1 Ceramic Matrix · 1 Glass | 18 | 6 | 1 → 7 mana |
| Smart Alloy | 1 Laminate · 1 Steel | 19 | 6 | 1 → 7 iron |

### Age 5 · Quantum Computing

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Quantum Dust | 1 Clay · 1 Spring Water | 14 | 6 | 1 → 5 mana |
| Qubit | 1 Quantum Dust · 1 Crystal | 15 | 6 | 1 → 5 knowledge |
| Entangled Pair | 2 Qubit | 16 | 6 | 1 → 6 mana |
| Quantum Core | 1 Entangled Pair · 1 Processor | 17 | 6 | 1 → 6 knowledge |
| Cryostat | 1 Quantum Dust · 1 Coolant | 18 | 6 | 1 → 7 water |
| Superconductor | 1 Cryostat · 1 Wire | 19 | 6 | 1 → 7 iron |

### Age 5 · Exotic Extraction

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Star Sand | — | 6 | 1 | 4 → 1 mana |
| Sky Salt | — | 6 | 1 | 4 → 1 water |
| Void Gem | 1 Star Sand · 1 Sky Salt | 16 | 6 | 1 → 6 devotion |
| Flux (fluid) | 1 Sky Salt · 1 Spring Water | 17 | 6 | 1 → 6 mana |
| Stardust | 1 Star Sand · 1 Flux | 18 | 6 | 1 → 7 knowledge |
| Sun Gold | 1 Void Gem · 1 Star Sand | 19 | 6 | 1 → 7 gold |

### Age 5 · Autonomous Production

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Model | 1 Brick · 1 Bread | 14 | 6 | 1 → 5 knowledge |
| Simulation | 2 Model | 15 | 6 | 1 → 5 knowledge |
| Planner | 1 Simulation · 1 Program | 16 | 6 | 1 → 6 culture |
| Optical Brain | 1 Planner · 1 Lens | 17 | 6 | 1 → 6 mana |
| Constructor | 1 Optical Brain · 1 Autonomous Core | 18 | 6 | 1 → 7 gold |
| Seed Factory | 1 Constructor · 1 Model | 19 | 6 | 1 → 7 iron |

### Age 6 · Matter Compilation

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Matter Dust | 1 Rubble · 1 Spring Water | 15 | 7 | 1 → 6 stone |
| Matter Lattice | 2 Matter Dust | 16 | 7 | 1 → 6 iron |
| Blueprint Thread | 1 Matter Lattice · 1 Flax | 17 | 7 | 1 → 7 knowledge |
| Pattern Cube | 1 Matter Lattice · 1 Brick | 18 | 7 | 1 → 7 gold |
| Atom Ink | 1 Matter Dust · 1 Linen | 19 | 7 | 1 → 8 culture |
| World Seed | 1 Pattern Cube · 1 Atom Ink | 20 | 7 | 1 → 8 devotion |

### Age 6 · Molecular Assembly

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Cell | 1 Flax · 1 Wild Grain | 15 | 7 | 1 → 6 food |
| Tissue | 2 Cell | 16 | 7 | 1 → 6 food |
| Cultured Feast | 1 Tissue · 1 Bread | 17 | 7 | 1 → 7 food |
| Living Wood | 1 Tissue · 1 Logs | 18 | 7 | 1 → 7 timber |
| Living Stone | 1 Tissue · 1 Clay | 19 | 7 | 1 → 8 stone |
| Healing Mist (fluid) | 1 Cell · 1 Spring Water | 20 | 7 | 1 → 8 water |

### Age 6 · Infinite Logistics

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Waystone | 1 Cut Stone · 1 Linen | 15 | 7 | 1 → 6 stone |
| Warp Key | 1 Waystone · 1 Offering | 16 | 7 | 1 → 6 devotion |
| Folded Space | 1 Warp Key · 1 Waystone | 17 | 7 | 1 → 7 mana |
| Gate Frame | 1 Folded Space · 1 Frame | 18 | 7 | 1 → 7 iron |
| Portal | 1 Gate Frame · 1 Warp Key | 19 | 7 | 1 → 8 gold |
| Infinite Cache | 1 Portal · 1 Crate | 20 | 7 | 1 → 8 gold |

### Age 6 · Stellar Energy

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Sunseed | 1 Spring Water · 1 Brick | 15 | 7 | 1 → 6 mana |
| Radiant Cell | 2 Sunseed | 16 | 7 | 1 → 6 gold |
| Star Mirror | 1 Sunseed · 1 Glass | 17 | 7 | 1 → 7 culture |
| Plasma (fluid) | 1 Radiant Cell · 1 Spring Water | 18 | 7 | 1 → 7 water |
| Star Engine | 1 Plasma · 1 Motor | 19 | 7 | 1 → 8 iron |
| Orbital Choir | 1 Star Mirror · 1 Offering | 20 | 7 | 1 → 8 devotion |

### Age 6 · Reality Engineering

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Reality Shard | 1 Offering · 1 Cut Stone | 15 | 7 | 1 → 6 mana |
| Phase Glass | 1 Reality Shard · 1 Clay | 16 | 7 | 1 → 6 knowledge |
| Time Thread | 1 Reality Shard · 1 Flax | 17 | 7 | 1 → 7 devotion |
| Reality Anchor | 1 Phase Glass · 1 Time Thread | 18 | 7 | 1 → 7 mana |
| Chronicle | 1 Time Thread · 1 Linen | 19 | 7 | 1 → 8 culture |
| Horizon | 1 Reality Anchor · 1 Chronicle | 20 | 7 | 1 → 8 gold |

### Age 6 · Industrial Ascension

| Item | Inputs | Seconds | Power | Trade |
| --- | --- | ---: | ---: | --- |
| Keystone | 1 Brick · 1 Offering | 15 | 7 | 1 → 6 devotion |
| Crown Mold | 1 Keystone · 1 Cut Stone | 16 | 7 | 1 → 6 stone |
| Sky Palace | 1 Crown Mold · 1 Planks | 17 | 7 | 1 → 7 timber |
| Throne | 1 Sky Palace · 1 Keystone | 18 | 7 | 1 → 7 culture |
| Celestial Crown | 1 Throne · 1 Crown Mold | 19 | 7 | 1 → 8 gold |
| Ascendant Seal | 1 Celestial Crown · 1 Reality Anchor | 20 | 7 | 1 → 8 knowledge |

## Alternate mill methods

The 122 alternatives below yield existing items in different batches, with different materials, completion times or power draw. These are automated processes only. Every process requires its family technology, the product technology and technologies for the materials it consumes. In **Recipes** expand a product and compare its listed alternatives. Choose the desired mill or change the method on a placed mill. Reconfiguration returns ingredients and unfinished work to Stock. Existing saves without a method keep the original recipe.

The definitions live in `src/industryProcesses.ts`. The verification suite feeds every alternative one batch of its listed ingredients, checks exact completion and waits for a second batch to ensure no unpaid output occurs.

### Kiln firing · Controlled Heat

| Item | Inputs | Batch | Seconds | Power |
| --- | --- | ---: | ---: | ---: |
| Brick | 2 Clay · 1 Logs | 2 | 17 | 3 |
| Cut Stone | 1 Rubble · 1 Clay · 1 Charcoal | 2 | 17 | 3 |
| Iron Ingot | 2 Iron Ore · 1 Charcoal | 2 | 13 | 3 |
| Copper Ingot | 2 Copper Ore · 1 Charcoal | 2 | 14 | 3 |
| Tin Ingot | 2 Tin Ore · 1 Charcoal | 2 | 15 | 3 |
| Glass | 2 Rubble · 1 Cinder | 2 | 17 | 3 |
| Pottery | 2 Clay · 1 Cinder | 2 | 12 | 3 |
| Firebrick | 1 Clay · 1 Brick · 1 Charcoal | 2 | 16 | 3 |
| Censer | 1 Clay · 1 Flax · 1 Cinder | 2 | 13 | 3 |
| Votive Lamp | 1 Pottery · 1 Flax · 1 Charcoal | 2 | 17 | 3 |

### Water mill · Waterpower

| Item | Inputs | Batch | Seconds | Power |
| --- | --- | ---: | ---: | ---: |
| Planks | 2 Logs · 1 Spring Water | 2 | 20 | 1 |
| Linen | 2 Flax · 1 Spring Water | 2 | 20 | 1 |
| Bread | 1 Flour · 1 Spring Water | 2 | 20 | 1 |
| Compost | 2 Wild Grain · 1 Spring Water | 2 | 14 | 2 |
| Flour | 2 Wild Grain · 1 Spring Water | 2 | 18 | 2 |
| Cord | 1 Flax · 1 Spring Water | 2 | 16 | 1 |
| Canvas | 1 Flax · 1 Linen · 1 Spring Water | 2 | 13 | 1 |
| Pipe | 2 Clay · 1 Spring Water | 2 | 16 | 3 |
| Pulp | 1 Logs · 1 Spring Water | 2 | 20 | 4 |
| Dye | 2 Flax · 1 Spring Water | 2 | 18 | 3 |

### Alloy casting · Advanced Metallurgy

| Item | Inputs | Batch | Seconds | Power |
| --- | --- | ---: | ---: | ---: |
| Bronze | 2 Copper Ore · 1 Tin Ore | 2 | 20 | 4 |
| Iron Plate | 1 Pig Iron · 1 Charcoal | 2 | 14 | 4 |
| Gear | 1 Pig Iron · 1 Coal | 2 | 15 | 4 |
| Steel | 2 Iron Ore · 1 Coke | 2 | 17 | 5 |
| Spring | 1 Iron Ore · 1 Steel | 2 | 18 | 5 |
| Fasteners | 1 Iron Ore · 1 Charcoal | 2 | 20 | 4 |
| Rivet | 1 Iron Ingot · 1 Coal | 2 | 21 | 5 |
| Steel Beam | 2 Steel · 1 Pig Iron | 2 | 20 | 5 |
| Bell | 1 Bronze · 1 Tin Ingot | 2 | 22 | 5 |
| Bearings | 1 Iron Ingot · 1 Copper Ingot | 2 | 20 | 5 |

### Press forming · Mechanical Assembly

| Item | Inputs | Batch | Seconds | Power |
| --- | --- | ---: | ---: | ---: |
| Wheel | 3 Planks | 3 | 18 | 5 |
| Slat | 2 Planks | 3 | 18 | 5 |
| Roller | 1 Planks · 2 Cut Stone | 3 | 21 | 5 |
| Crate | 2 Planks · 1 Linen | 3 | 18 | 6 |
| Pallet | 2 Planks · 1 Fasteners | 3 | 21 | 6 |
| Barrel | 2 Planks · 1 Bronze | 3 | 19 | 6 |
| Frame | 2 Planks · 1 Fasteners | 3 | 18 | 6 |
| Loom | 2 Planks · 1 Cord | 3 | 24 | 6 |
| Chute | 2 Planks · 1 Cord | 3 | 22 | 5 |
| Belt Strip | 2 Canvas · 1 Planks | 3 | 19 | 5 |

### Chemical process · Industrial Chemistry

| Item | Inputs | Batch | Seconds | Power |
| --- | --- | ---: | ---: | ---: |
| Concrete | 1 Rubble · 1 Clay · 1 Spring Water | 2 | 16 | 6 |
| Reagent | 1 Salt · 1 Lime | 2 | 19 | 6 |
| Elixir | 1 Incense · 1 Spring Water · 1 Reagent | 2 | 20 | 6 |
| Distillate | 2 Spring Water · 1 Salt | 2 | 21 | 6 |
| Coolant | 2 Spring Water · 1 Lime | 2 | 16 | 6 |
| Filter | 1 Charcoal · 1 Flax | 2 | 20 | 6 |
| Incense | 1 Flax · 1 Charcoal · 1 Reagent | 2 | 20 | 5 |
| Preserves | 2 Fruit · 1 Salt | 2 | 18 | 5 |
| Lubricant | 1 Crude Oil · 1 Reagent | 2 | 19 | 7 |
| Resin | 1 Heavy Oil · 1 Lime | 2 | 20 | 7 |

### Assembly line · Mass Production

| Item | Inputs | Batch | Seconds | Power |
| --- | --- | ---: | ---: | ---: |
| Tools | 2 Iron Plate · 1 Logs | 3 | 22 | 5 |
| Axle | 2 Logs | 3 | 18 | 5 |
| Pump | 1 Frame · 1 Pipe · 1 Valve | 3 | 22 | 6 |
| Motor | 2 Coil · 1 Bearings | 3 | 27 | 8 |
| Spare Parts | 1 Iron Plate · 2 Gear | 3 | 25 | 7 |
| Die | 1 Steel · 2 Iron Plate | 3 | 27 | 7 |
| Valve | 2 Pipe · 1 Steel | 3 | 25 | 7 |
| Piston | 2 Iron Plate · 1 Pipe | 3 | 25 | 7 |
| Signal Lamp | 2 Glass · 1 Wire | 3 | 29 | 7 |
| Gripper | 1 Spring · 2 Slat | 3 | 23 | 8 |

### Reclaimed feedstock · Industrial Recycling

| Item | Inputs | Batch | Seconds | Power |
| --- | --- | ---: | ---: | ---: |
| Iron Ingot | 1 Scrap | 1 | 16 | 1 |
| Copper Ingot | 1 Scrap · 1 Salt | 1 | 17 | 1 |
| Tin Ingot | 1 Scrap · 1 Clay | 1 | 19 | 1 |
| Iron Plate | 1 Scrap · 1 Salvage | 1 | 15 | 1 |
| Fasteners | 1 Scrap | 1 | 20 | 1 |
| Casting | 1 Scrap · 1 Cut Stone | 1 | 19 | 2 |
| Planks | 1 Pulp · 1 Flax | 1 | 22 | 1 |
| Linen | 1 Recycled Sheet | 1 | 22 | 1 |
| Manifest | 1 Recycled Sheet · 1 Slat | 1 | 22 | 1 |
| Crate | 1 Pulp · 1 Recycled Sheet | 1 | 16 | 1 |

### Precision etching · Microelectronics

| Item | Inputs | Batch | Seconds | Power |
| --- | --- | ---: | ---: | ---: |
| Substrate | 1 Silica · 1 Glass | 2 | 15 | 8 |
| Etched Board | 1 Silica · 2 Wire | 2 | 16 | 8 |
| Circuits | 1 Wafer · 1 Fine Wire | 2 | 17 | 8 |
| Resistor | 1 Silica · 1 Charcoal | 2 | 18 | 8 |
| Capacitor | 1 Wafer · 1 Wire | 2 | 20 | 8 |
| Controller | 1 Chip · 1 Sensor | 2 | 21 | 8 |
| Processor | 2 Chip · 1 Fine Wire | 2 | 20 | 9 |
| Memory | 1 Wafer · 1 Circuits | 2 | 21 | 9 |
| Logic Gate | 1 Etched Board · 1 Fine Wire | 2 | 20 | 8 |
| Optical Bus | 1 Silica · 1 Glass · 1 Lens | 2 | 22 | 9 |

### Composite molding · Composite Materials

| Item | Inputs | Batch | Seconds | Power |
| --- | --- | ---: | ---: | ---: |
| Drone Frame | 1 Laminate · 1 Fasteners | 2 | 20 | 7 |
| Synthetic Joint | 1 Laminate · 1 Bearings | 2 | 18 | 8 |
| Servo | 1 Laminate · 1 Coil · 1 Sensor | 2 | 18 | 7 |
| Actuator | 1 Carbon Mesh · 1 Coil | 2 | 17 | 7 |
| Turbine | 1 Carbon Mesh · 1 Bearings · 1 Steel | 2 | 18 | 6 |
| Girder | 1 Smart Alloy · 1 Steel | 2 | 17 | 6 |
| Insulator | 1 Ceramic Matrix · 1 Clay | 2 | 16 | 7 |
| Freight Car | 1 Laminate · 2 Wheel | 2 | 18 | 6 |
| Stamped Case | 1 Laminate · 1 Carbon Mesh | 2 | 19 | 6 |
| Silo Kit | 1 Ceramic Matrix · 1 Planks | 2 | 17 | 5 |

### Crystal channeling · Quantum Computing

| Item | Inputs | Batch | Seconds | Power |
| --- | --- | ---: | ---: | ---: |
| Sensor | 1 Crystal · 1 Fine Wire | 1 | 8 | 10 |
| Controller | 1 Quantum Dust · 1 Circuits | 1 | 10 | 10 |
| Autonomous Core | 1 Entangled Pair · 1 Circuits | 1 | 10 | 11 |
| Qubit | 1 Crystal · 1 Silica | 1 | 8 | 11 |
| Superconductor | 1 Fine Wire · 1 Quantum Dust | 1 | 11 | 11 |
| Cryostat | 1 Glass · 1 Quantum Dust | 1 | 10 | 11 |
| Memory | 1 Qubit · 1 Chip | 1 | 10 | 11 |
| Optical Brain | 1 Qubit · 1 Lens | 1 | 10 | 11 |
| Simulation | 1 Qubit · 1 Model | 1 | 8 | 11 |
| Quantum Core | 1 Entangled Pair · 1 Memory | 1 | 10 | 11 |

### Cell culture · Molecular Assembly

| Item | Inputs | Batch | Seconds | Power |
| --- | --- | ---: | ---: | ---: |
| Fruit | 1 Cell · 1 Spring Water | 3 | 22 | 7 |
| Bread | 1 Cell · 1 Flour | 3 | 26 | 6 |
| Orchard Seed | 1 Cell · 1 Clay | 3 | 20 | 7 |
| Compost | 1 Cell · 1 Wild Grain | 3 | 19 | 7 |
| Living Wood | 1 Cell · 2 Logs | 3 | 31 | 11 |
| Living Stone | 1 Cell · 2 Rubble | 3 | 32 | 11 |
| Healing Mist | 1 Tissue · 1 Spring Water | 3 | 34 | 11 |
| Cultured Feast | 1 Tissue · 1 Fruit · 1 Salt | 3 | 29 | 11 |
| Synthetic Silk | 1 Tissue · 1 Fiber | 3 | 31 | 9 |
| Polymer | 1 Cell · 1 Resin | 3 | 29 | 9 |
| Aerogel | 1 Cell · 1 Silica | 3 | 31 | 10 |

### Matter printing · Matter Compilation

| Item | Inputs | Batch | Seconds | Power |
| --- | --- | ---: | ---: | ---: |
| Pump | 1 Matter Lattice · 1 Pipe | 2 | 11 | 11 |
| Motor | 1 Matter Lattice · 1 Coil | 2 | 14 | 13 |
| Processor | 1 Matter Lattice · 1 Chip | 2 | 15 | 14 |
| Autonomous Core | 1 Matter Lattice · 1 Processor | 2 | 15 | 14 |
| Matter Lattice | 1 Matter Dust · 1 Star Sand | 2 | 14 | 15 |
| Phase Glass | 1 Matter Dust · 1 Glass | 2 | 14 | 15 |
| Reality Anchor | 1 Matter Lattice · 1 Reality Shard | 2 | 16 | 15 |
| Stardust | 1 Matter Dust · 1 Star Sand | 2 | 16 | 14 |
| Time Thread | 1 Blueprint Thread · 1 Crystal | 2 | 15 | 15 |
| Gate Frame | 1 Matter Lattice · 1 Waystone | 2 | 16 | 15 |
| Star Engine | 1 Matter Lattice · 1 Radiant Cell | 2 | 17 | 15 |
