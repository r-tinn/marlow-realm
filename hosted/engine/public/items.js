export const values={raw:3,ore:6,logs:4,trout:8,loaf:12,egg:3,wool:7,milk:4,flour:6,shard:14,meat:3,roast:9,hide:8,leather:8,jerkin:32,oak:9,yew:18,iron:11,silver:21,elder:55,starore:65}
export const items = {
 sword:['Adventurer’s blade','Use melee when attacking a foe.'],
 axe:['Wood axe','Cut lime or beech, oak at Woodcutting 2, yew at 4 and elder at 5.'],
 pick:['Copper pick','Mine copper, iron at Mining 2, silver at 4 and star ore at 5.'],
 rod:['Fishing rod','Use on ripples along the Thames.'],
 bread:['Fresh bread','Eat to restore 12 health.'],
 pie:['Tavern pie','Eat to restore 24 health.'],
 trout:['Cooked trout','Eat to restore 18 health.'],
 potion:['Blue cordial','Drink to restore 20 mana.'],
 raw:['Raw trout','Cook on a campfire or bring two to Nell.'],
 meat:['Raw meat','Use beside a campfire to make a roast.'],
 roast:['Campfire roast','Eat to restore 20 health.'],
 hide:['Hide','Take to a tanner or supply the guard beyond Borlase.'],
 leather:['Leather','A tanner can stitch three pieces into a jerkin.'],
 jerkin:['Leather jerkin','While carried, reduces incoming damage by 1. Does not stack.'],
 logs:['Logs','Light a cooking fire, forge armour or sell at Sainsbury’s.'],
 oak:['Oak logs','Cut at Woodcutting 2. Useful for the racing skiff and cider press.'],
 yew:['Yew logs','Cut at Woodcutting 4. Tess can mount silver on yew to make a brooch.'],
 elder:['Elder logs','Cut in the wilderness at Woodcutting 5. Sell for '+values.elder+' gold at the market or Sainsbury’s.'],
 ore:['Copper ore','Bring ore and logs to the anvil on High Street.'],
 iron:['Iron ore','Mine at Mining 2. Bring iron to the guard or the cider orchard.'],
 silver:['Silver ore','Mine at Mining 4. Take two and a yew log to Tess for a brooch.'],
 starore:['Star ore','Mine in the wilderness at Mining 5. Sell for '+values.starore+' gold at the market or Sainsbury’s.'],
 bones:['Bones','Bury to train Prayer and settle the dead.'],
 bell:['Stolen bell','Return it to Captain Wren on High Street.'],
 wheat:['Wheat','Take this to the windmill at Pound Mill Farm.'],
 flour:['Flour','Bake it in the stone oven by Betty.'],
 loaf:['Mill loaf','Eat to restore 22 health or give to Betty.'],
 egg:['Hen’s egg','Betty needs an egg, milk and a mill loaf.'],
 milk:['Fresh milk','Take this to Betty or sell at the market.'],
 wool:['Fleece','Sell this at St Swithun’s Market.'],
 shard:['River shard','Take three to Master Alder at Borlase.'],
 rune:['Flint rune','Break to strike harder for ten hits.'],
 pennant:['Gold regatta pennant','Click to take your prize to Captain Wren.'],
 crest:['Drowned knight’s crest','Click to return the crest to Sergeant Hart.'],
 charter:['Tavern deed','Your name appears beside the seal of Marlow. Click to visit your tavern.'],
 coins:['Gold pieces','Spend at the pubs, the smith and Sainsbury’s.']
}
export const supplies={bread:3,pie:7,potion:5}
export const market={...supplies,rune:35,raw:6,wheat:4,milk:7,egg:6,logs:8,ore:11}
export const farmItems={hen:'egg',cow:'milk',sheep:'wool'}
export const gifts=['bread','potion','pie','raw','trout','logs','ore','bones','coins','wheat','flour','loaf','egg','milk','wool','shard','rune','meat','roast','hide','leather','jerkin','oak','yew','iron','silver','elder','starore']
export const skills={combat:['Combat','sword'],magic:['Magic','bolt'],wood:['Woodcutting','axe'],mining:['Mining','pick'],fishing:['Fishing','rod'],cooking:['Cooking','fire'],spirit:['Prayer','prayer'],farming:['Farming','wheat'],smithing:['Smithing','anvil']}
export const quests=[
 ['The Restless Bell','Speak to Captain Wren','Find the guard in blue on High Street. A bell is missing from All Saints’ and something is stirring in the churchyard.', 'captain'],
 ['The Restless Bell','Bury bones in Marlow','Collect bones around All Saints’ or defeat monsters. Select the bones in your pack to bury them anywhere in town.', 'grave'],
 ['The Restless Bell','Find Brother Ash','Speak to the keeper by the west door of All Saints’ Church.','church'],
 ['The Restless Bell','Defeat the Bell Thief','Reach Combat 3 by fighting goblins or skeletons. Cross Marlow Bridge and head east. Bring a friend or stock up on pies.','warden'],
 ['The Restless Bell','Return to Captain Wren','Bring the bell back to the captain on High Street.','captain'],
 ['The Restless Bell','Bell restored','The bells ring over Marlow once again. Your gilded armour marks you as a guardian of the town.','captain']
]
export const level=x=>1+Math.floor(Math.sqrt(x/40))
export const need=lv=>40*lv*lv
export const gear=['Adventurer’s blade','Copper blade','Gilded blade']
export const styles=['short','long','braid','beard']
export const colours=['#18736c','#b5363a','#405db8','#71429e','#52833b','#d4892d','#444658','#ce6288']
export const names=['Rowan','Pip','Hazel','Finch','Moss','Elowen','Robin','Jasper','Kit','Willow','Sage','Merry','Wren','Dale','Penny','Reed']
