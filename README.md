# Marlow • The Restless Bell

A small cooperative browser RPG set around Marlow High Street. The world is designed for friends, with up to 24 simultaneous players on a single server. The game has its own original models, interface, music and quests.

![High Street, looking toward The Chequers](screenshots/high-street.png)

[Play the public game](https://marlow-realm.e-aljibury96.chatgpt.site)

## Run locally

Install Node.js 24 and pnpm, then run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm start
```

The root project runs the WebSocket server and browser game. The [hosted version](hosted/README.md) contains a separate copy of the game with a Cloudflare Worker and D1 multiplayer backend. For changes to both editions, update the corresponding files in the root game and in `hosted/engine`. GitHub pushes do not deploy the public game.

## Play on a Mac

Double-click **Play Marlow.command**, or run `node server.js` here. Open [Marlow](http://localhost:4173) in a browser with WebGL 2. Keep the server running for the whole party.

Click your name beside the chat box to change your appearance. Click **Quest** under the chat to walk to Captain Wren by The Chequers. Press **J** for the quest journal and shortcuts to side quests. Press **M** for the [north-up town map](screenshots/town-map.png). Click a name to walk to its entrance, or choose **Hide names** to see the streets. The gold key takes you inside Marlow Bank.

**Invite** beside the Map button gives you a link to send to friends on your local network. Their browser must be able to reach the host computer. If your Mac has several network interfaces, the server prints the alternative addresses in Terminal. Guest Wi-Fi and some VPNs can isolate devices. The game does not set up a public address.

The host saves your name, look, inventory, equipment, skills, purse, bank balance and quests in the `saves` directory. Your browser remembers the key for your character. Return in the same browser using the same address. Clearing site data or switching browsers will give you a fresh character. You return to High Street with full health on login. Chat, current positions and temporary resource depletion are not stored across restarts.

## Controls

| Action | Controls |
| --- | --- |
| Walk | Click the ground, minimap or town map, or hold WASD |
| Turn and tilt | Drag the scene, Q and E to turn, compass to face north |
| Zoom | Wheel, pinch or + and − |
| Interact | Click a character, building with a vendor, tree, outcrop, loose bones, fire or ripples |
| More actions | Right-click or press and hold on touchscreens |
| World map | M or the map button by the compass |
| Backpack, skills and quests | B, K and J |
| Fight | 1 for melee or 2 for River bolt, then click a monster |
| Recover | 3 to heal, 4 to eat, 5 to recall to High Street |
| Chat | Enter to type and Enter to send |
| Cancel | Escape |
| Help | ? or Settings → How to play |

Click a friend to give them supplies or gold. Nearby players who damage the same monster share the reward. Bring pies if you cross the bridge. You keep your items if you fall.

## First few levels

**K** opens Skills. Scroll down to find a resource. Your adventurer walks to the nearest available node. The server checks your own levels, including when a friend supplies materials.

| Skill | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 |
| --- | --- | --- | --- | --- | --- |
| Woodcutting | Lime, beech | Oak | Fit racing oars with Fishing 3 | Yew | Elder |
| Mining | Copper | Iron | Repair the cider press | Silver | Star ore |
| Combat | All ordinary enemies | | Bell Thief | | Drowned Knight with a commission |
| Cooking | Fish, roasts, bread | Tavern Trail reward | Guild supper | | |

**Wilderness.** The darker woodland around Marlow is open to the edges of the map. Giants, warlocks, fiends and drakes guard flint rune caches in Thornwild, Black Pines and Ashwater Reach. Look for star ore and elder trees at level 5 Mining and Woodcutting. The Skills tab has direct routes marked with a skull. The minimap shows nearby enemies in red, elder trees in teal, star ore as blue crystals and rune caches as gold dots.

**Ambushes.** Highwaymen, skeletons, ghouls and the beasts beyond the skull post attack on sight, even at level one. You can fight back immediately. Watch for red dots and the warning above the chat. Run beyond your pursuer’s territory or press **5** to recall home. If you die you wake on High Street at full health with your inventory and gold.

For magic, reach Woodcutting 2 and Mining 2 and give a log and copper ore to Master Alder. For better armour, take two logs, three copper ore and 10 gold to Tess by the High Street anvil. At Smithing 2, two silver ore, one yew log and 50 gold buy a brooch that reduces damage by one.

**Animals and cooking.** Click a cow, sheep or hen to choose between gathering milk, fleece or eggs and **Slaughter** for meat and bones. Cows and sheep also yield hides. Click a hide in your bag to visit the nearest tanner. The Ragman at the Horse Fair and Jory of Spittal at St Swithun’s charge one gold per hide. They can stitch three leather into a jerkin for free. Carry one to reduce each incoming hit by one. Extra jerkins give no extra protection. Ducks take crumbs. Click ordinary logs in your bag to light a fire. Click raw trout or meat beside the fire to cook that ingredient. Eat a roast for 20 health, sell hides at the market and bury bones for Prayer. Other players can use your fire for a minute.

## Three adventures in the journal

Press **J** and expand a title to see your progress, requirements and travel buttons.

- **Against the Current** starts at either Thames landing. Reach Fishing 3 and Woodcutting 3. Deliver two oak logs and a cooked trout, then take the long course and return the pennant to Captain Wren for 90 gold and six extra mana. Short crossings are always free. Both trips follow a set course, and you can turn the camera as you row. If you disconnect, the fitted skiff stays unlocked but the pennant requires a completed trip.
- **The Drowned Knight** starts with the King’s Guard beyond Borlase. Bring two iron ore and one hide at Combat 5 and Prayer 3. Every friend needs a commission to join the fight. Take the crest from the south bank to the guard for 150 gold and eight extra health.
- **Keys to the House** starts at The Oarsman. Earn the six original pub stamps, reach Cooking 3 and Farming 2, then supply two roasts, two mill loaves and milk. Bring two oak logs and two iron ore to the orchard at Mining 3. At a trail pub you can buy a permanent deed for 200 gold. Each adventurer can own one pub and friends may choose the same one. Rest for free and sell house suppers of roast, mill loaf and egg for 45 gold. Select the deed in your pack to return.

## A loop from Market Square

Follow Spittal Street northeast from the obelisk to The Oarsman, on the right as you walk up the street. The four brawlers attack automatically east of the red line. Retreat west to end the fight. The guild and indoor bar are safe. West Street ends at the King’s Guard. Before the school, head south along Portlands Alley through the Horse Fair to Pound Lane and Higginson Park. Pick up scattered goods and watch your purse. A thief can hold up to three gold at a time. Speak to either cutpurse to recover the money, even after rejoining. Banked gold stays safe.

## Beyond the High Street

- Follow a horse and cart to the roundabout and click the obelisk to read its directions. Carts pass through the streets without blocking your path.
- Watch the traders carry their takings to Marlow Bank opposite Sainsbury’s. Click **Market → Marlow Bank** to walk there and put away gold or withdraw it. Miners and woodcutters leave the ore and trees available to players.
- In Higginson Park, follow the path past Court Garden House and the Millennium Maze to fish with Nell on the Thames. Continue upstream for Higginson Meadow. Look for the grazing livestock, hen pen and wheat. Watch for goblins on the way back through the park and churchyard.
- At All Saints’, take bones from the churchyard, bury them from the backpack and pray at the altar. A blessing absorbs part of the damage from incoming blows. Cross the bridge with friends to find the Bell Thief.
- Look for the turning sails at Pound Mill Farm. Harvest wheat, grind it into flour and bake it in the stone oven. At Farming 2 give Betty a mill loaf, fresh milk and a hen’s egg to unlock double baking.
- Buy supplies or sell fleece and other goods at St Swithun’s Market. A flint rune empowers ten attacks.
- Cross the bridge and pass the frontage of the Compleat Angler on the east side. Beyond the shrine, giants, the warlock, a drake and a demon patrol the open heath. Bring Master Alder three shards to increase your mana permanently.
- Open **J → The Ash Bounty** to find the Wilderness east of the bridge on the south bank. Fight the Cinder drake and Ash demon, then visit the bank for 180 gold and three runes. Friends can earn credit together. There is no player combat.
- Collect a stamp at each of six pubs for the Tavern Trail. Reach Cooking 2 and visit a trail pub with all six stamps for your reward. Click the sign or the front of a pub to walk up to the bar. Close the dialogue to explore inside.

## Music and display

The original score starts on your first click, tap or keypress. The game picks one of four tunes as you travel. Open **Music** with the bottom-right note to change the volume, pick a track or mute the score. **Choose local music** loops an audio file from your device for this session. The file stays in your browser. You can switch sound effects on or off separately.

If the game feels slow, switch Graphics to Low in Settings. The game limits the rendering resolution and skips distant scenery and character animations. On a small screen, use the backpack button at the top right to open the sidebar. Tap the active tab or tap the world to close it.

## Views from the game

| Along the Thames | In town | Beyond the shops |
| --- | --- | --- |
| [Marlow Bridge](screenshots/marlow-bridge.png) | [The Chequers](screenshots/chequers.png) | [Borlase School](screenshots/borlase.png) |
| [All Saints’ and the churchyard](screenshots/all-saints.png) | [Sainsbury’s](screenshots/sainsburys.png) | [St Swithun’s Market](screenshots/market.png) |
| [Higginson Park](screenshots/higginson-park.png) | [The Obelisk](screenshots/obelisk.png) | [Pound Mill Farm](screenshots/pound-mill.png) |
| [Giant’s Reach](screenshots/giants.png) | [George & Dragon](screenshots/george-and-dragon.png) | [World map](screenshots/town-map.png) |
| [Higginson Meadow](screenshots/higginson-meadow.png) | [Marlow Bank](screenshots/marlow-bank.png) | [The Ash Bounty](screenshots/ash-bounty.png) |
| [Regatta](screenshots/regatta.png) | [The Oarsman](screenshots/oarsman.png) | [King’s Guard](screenshots/kings-guard.png) |
| [Knight’s Rest](screenshots/knight.png) | [Portlands Alley](screenshots/portlands-alley.png) | [Silver Pit](screenshots/silver-pit.png) |
| [Livestock](screenshots/livestock.png) | [Horse Fair](screenshots/horse-fair.png) | [Yew Wood](screenshots/yew-wood.png) |
| [Cider Orchard](screenshots/orchard.png) | [House supper](screenshots/tavern.png) | [Brawlers’ End](screenshots/brawl.png) |
| [The Compleat Angler](screenshots/compleat-angler.png) | [Liston Court ambush](screenshots/highwayman.png) | [Court Garden House](screenshots/court-garden.png) |
| [Fishing with Nell](screenshots/thames-fishing.png) | [Map without names](screenshots/streets.png) | [Pound Lane junction](screenshots/pound-lane.png) |
| [Ashwater Reach](screenshots/ashwater-reach.png) | [Horse Fair tannery](screenshots/tannery.png) | [Black Pines](screenshots/black-pines.png) |

## Running on another host

Use Node.js 20 or newer. From a fresh checkout, install the one server dependency with `pnpm install --frozen-lockfile` or `npm install`. Then run `node server.js`. All browser assets are local, including Three.js and the pixel font. No build step, API keys or database are needed. Run `node --test` for the simulation tests.

For friends on separate networks, run a single copy of the Node server on a host reachable by everyone. The included Dockerfile is an alternative to installing Node. Use a persistent volume at `/data` with that image, or specify a writable `SAVE_DIR` with Node. The server listens on `HOST` (default 0.0.0.0) and `PORT` (default 4173) and serves both the game and WebSockets at `/play`. An HTTPS reverse proxy should preserve the Host header and support WebSocket upgrades. Multiple independent instances would split the party.

This is a trusted-friends game. By default anyone who can reach the server can join. For a remotely accessible server, set `WORLD_KEY` to a long random alphanumeric value and use HTTPS. The group's game link takes the form `https://your-host.example/#invite=YOUR_WORLD_KEY`. The built-in Invite button preserves that fragment. This shared code gates entry to the world. There are no user accounts or account recovery. Keep saves private.

## About the setting

The grid follows High Street. The town map faces north and shows the bend in the Causeway and the Thames. The walkable grid straightens the waterfront and stretches the bridge for rowing. Other distances are compressed. The pubs, The Ivy, bank and shops have walkable interiors. Borlase and All Saints’ have outdoor quest givers. The bank, market, mill, fields, quarry and monster territories are fantasy additions or adaptations for the adventure. The scenery is made from original geometry, hand-drawn signs and procedural surfaces. No photographs, Street View tiles or existing game assets are bundled.

[The Marlow Society’s town walk](https://www.marlowsociety.org.uk/_webedit/uploaded-files/All%20Files/Town%20Tour%202/MRWW1_Town_Walk_August_2018.pdf#page=2) describes the route from West Street down Portlands Alley to Pound Lane. The game places a horse fair along this route. [The Oarsman](https://theoarsman.co.uk/contact-us/) stands at 46 Spittal Street. The brawl, the thieves and all characters are fictional.

The park draws on the [council plan](https://media.buckinghamshire.gov.uk/documents/Higginson-Park-Map-R1_XWF5an9.pdf) and [Court Garden House listing](https://historicengland.org.uk/listing/the-list/list-entry/1125078). The [Compleat Angler](https://www.macdonaldhotels.co.uk/compleat-angler) and Court Garden House are exterior landmarks.

Road geometry draws on [Marlow Town Council’s map](https://www.marlow-tc.gov.uk/wp-content/uploads/2023/07/Get-Active-Map-2.pdf) and map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The [obelisk junction](https://www.buckinghamshire.gov.uk/blogs/highways-highlight/marlow-obelisk/) and [two roundabouts by the park](https://www.marlowbowls.co.uk/directions-to-the-club/) are scaled for the cart route.

The layout was informed by [Marlow's town walk](https://www.marlowsociety.org.uk/self-guided-walks/), [aerial imagery of central Marlow](https://www.google.com/maps/@?api=1&map_action=map&center=51.56976,-0.77638&zoom=17&basemap=satellite), [High Street in Street View](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=51.57034,-0.77532&heading=50&pitch=7&fov=90), the [street retail plan](https://www.sorbonestates.com/wp-content/uploads/2024/08/72-High-Street-Marlow-Retail-Brochure.pdf#page=6) and [Higginson Park information](https://www.buckinghamshire.gov.uk/schools-libraries-parks/leisure/find-a-park-or-play-area/higginson-park/).

Landmark details draw on [the bridge and All Saints](https://commons.wikimedia.org/wiki/File:Marlow_Suspension_Bridge_and_All_Saints_Church_-_geograph.org.uk_-_491400.jpg), [Borlase School](https://britishlistedbuildings.co.uk/101217598-borlase-school-marlow), [the obelisk inscriptions](https://heritageportal.buckinghamshire.gov.uk/Monument/MBC3597) and [The Chequers](https://britishlistedbuildings.co.uk/101125066-chequers-hotel-marlow).

Three.js is included under the MIT license. Jersey 10, Cinzel and Alegreya are included under the SIL Open Font License. License files are in `public/vendor`. The `ws` package includes its MIT license.
