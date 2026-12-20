// ================= スプライト (16x16 / 魔竜 32x32) & タイル =================
const SPR={
  pD1:["................","....oooooooo....","...ohmmhhhHho...","..ohmhhygyhHho..","..oHhyyYwyyhHo..","..oHssessessHo..","..oHssssssssHo..","...ooSssssSoo...","..oaaobyyboaao..",".oahabbwgbbahao.",".os.oBbbbbBo.so.",".oo.oKkyykKo.oo.","....oBbbbbBo....","...oBbo..oBbo...","...okko..okko...","..oKKko..oKKko.."],
  pD2:["................","....oooooooo....","...ohmmhhhHho...","..ohmhhygyhHho..","..oHhyyYwyyhHo..","..oHssessessHo..","..oHssssssssHo..","...ooSssssSoo...","..oaaobyyboaao..",".oahabbwgbbahao.",".oo.oBbbbbBo.so.","....oKkyykKo.oo.","...oBbobbbBo....","...okko..oBbo...","...oKKo..okko...","...ooo...oKKko.."],
  pU1:["................","....oooooooo....","...ohmmhhhHho...","..ohmmhhhhHHho..","..oHyyyyyyyyHo..","..oHhhhHHHHHHo..","...ooHHHHHHoo...","..oaaobbbboaao..",".oahabBbbBBahao.",".os.obBBBBbo.so.",".oo.oKkkkkKo.oo.","....obBBBBbo....","...oBbo..oBbo...","...okko..okko...","..oKKko..oKKko..","..oooo....oooo.."],
  pU2:["................","....oooooooo....","...ohmmhhhHho...","..ohmmhhhhHHho..","..oHyyyyyyyyHo..","..oHhhhHHHHHHo..","...ooHHHHHHoo...","..oaaobbbboaao..",".oahabBbbBBahao.",".oo.obBBBBbo.so.","....oKkkkkKo.oo.","...oBboBBBbo....","...okko..oBbo...","...oKKo..okko...","...ooo...oKKko..",".........oooo..."],
  pS1:["................","....oooooooo....","...ohmhhhhHho...","..ohmmhhhhygyo..","..oHhyyyyyyYwo..","..oHHhsssseso...","...oHssssssso...","....ooSsssSo....","...oaaobbbyoo...","..oahabbbbgwo...","..oBhabbbbsso...","...ooKkyykKoo...","....obbbbbBo....","...oBbo..oBbo...","..okKko..okKko..","..oooo....oooo.."],
  pS2:["................","....oooooooo....","...ohmhhhhHho...","..ohmmhhhhygyo..","..oHhyyyyyyYwo..","..oHHhsssseso...","...oHssssssso...","....ooSsssSo....","...oaaobbbyoo...","..oahabbbbgwo...","..oBhabbbbsso...","...ooKkyykKoo...","....obbbbbBo....",".....oBbbBo.....","....okKkkKo.....","....ooooooo....."],
  slime:["................","................","......oooo......","....oolllgoo....","...olwwlggggo...","..olwlgggggggo..","..olggggggggdo..",".oogggggggggdoo.",".ogggweegweegdo.",".ogggweegweegdo.",".oggggggggggddo.",".odggggggggdddo.",".ooddggggddddoo.","..ooddddddddoo..","....oooooooo....","................"],
  slime2:["................","................","................","................",".....oooooo.....","...oollllggoo...","..olwwlggggggo..",".oollggggggggoo.",".ogggweegweegdo.",".ogggweegweegdo.",".oggggggggggddo.","ooggggggggggddoo","ooddggggggggddoo",".ooddddddddddoo.","..oooooooooooo..","................"],
  roper:["................","....oooooooo....","...olllrrrrdo...","..olllrrrrrrdo..",".ollrrrrrrrrddo.",".ororykrrkyrldo.",".oroyykrrkyyrdo.",".orrrrrrrrrdddo.","..odrrkrrkrrdo..","...oodrrrrdoo...","..oroodrrdooro..",".ordoorrroodro..",".odo.ororo.odo..","oo...od.do...oo.",".....oo.oo......","................"],
  roper2:["................","....oooooooo....","...olllrrrrdo...","..olllrrrrrrdo..",".ollrrrrrrrrddo.",".ororykrrkyrldo.",".oroyykrrkyyrdo.",".orrrrrrrrrdddo.","..odrrkrrkrrdo..","...oodrrrrdoo...",".oroodrrrdoodro.","ordo.ororo.odro.",".oo..or.ro..oo..","....odo.odo.....","....oo...oo.....","................"],
  hyper:[".ooo........ooo.","owwwo......owwwo","owcwwo....owwcwo",".owccwo..owccwo.","..oocwoooowcoo..","....ooyyyyoo....","...oyryyyyryo...","...oykyyyykyo...","....ooyyyyoo....","....ookkkkoo....","....ooydddyo....",".....ookkoo.....",".....ooydyo.....","......okko......",".......oo.......","................"],
  hyper2:["................","................","................",".....oooooo.....","....ooyyyyoo....",".ooooyryyryoooo.","owwwoykyykyowwwo","owccwoyyyyowccwo",".ooccokkkkoocoo.","..oo.oyddyo.oo..",".....ookkoo.....",".....ooydyo.....","......okko......",".......oo.......","................","................"],
  kobold:["..oo......oo..w.",".obbo....obbowgo",".obloooooobbowgo","..oblbbbbblbo.o.","..obbrbbbrbbo.d.","..oblbloolblo.d.","...oowllwloo..d.","....oobbbboo..d.","..ooorrrrrooo.d.",".obborrbrrobood.",".ob.orrrrro.bbd.","..o.obbbbbo.o.d.","....obboobo...d.","...obbo.obbo..d.","...oddo.oddo..o.","...ooo...ooo...."],
  kobold2:["..oo......oo....",".obbo....obbo.w.",".obloooooobbowgo","..oblbbbbblbowgo","..obbrbbbrbbo.o.","..oblbloolblo.d.","...oowllwloo..d.","....oobbbboo..d.","..ooorrrrrooo.d.",".obborrbrrobood.",".oo.orrrrro.bbd.","....obbbbbo.o.d.","...obbo.obo...d.","...oddo.obbo..d.","...ooo..oddo..o.","........ooo....."],
  eel:["......offo......",".....oflloo.....","....ooleeeoo....","...ooleyeeeeo...","...oleeeeeedo...","...oooddeeedo...",".......oeedffo..","......ooledoo...",".......oleedo...","......oleedoo...",".....oleedoo....","....oleedoo.....","....oeeedoo.....","..wwoeeedooww...",".w..ooodooo..w..","................"],
  eel2:[".......offo.....","......oflloo....",".....ooleeeoo...","....ooleyeeeeo..","....oleeeeeedo..","....oooddeeedo..","........oeedffo.",".....ooleedoo...","....oleedoo.....",".....oleedoo....","......oleedo....",".....oleedoo....","....oeeedoo.....",".ww.oeeedoo.ww..","....ooodooo.....","................"],
  zombie:[".....oooooo.....","....olggggdo....","...olggggggdo...","...ogkrggkrgo...","...ogkkggkkgo...","...odggkkggdo...","....oodggdoo....","..ooooppppooo...",".olggoppppgglo..",".ogddoppPppddo..",".ooo.opPPppo.o..",".....opPPppo....","....opPo.oPpo...","....odgo.odgo...","...odggo.odggo..","...oooo...oooo.."],
  zombie2:[".....oooooo.....","....olggggdo....","...olggggggdo...","...ogkrggkrgo...","...ogkkggkkgo...","...odggkkggdo...","....oodggdoo....","..ooooppppooo...",".ogddoppppgdlo..",".ooo.oppPppggo..",".....opPPppo.o..","....opPPPppo....","....odgo.oPpo...","...odggo.odgo...","...oooo..odggo..",".........oooo..."],
  skeleton:[".....oooooo...s.","....owwwwwgo.osb","...owwwwwwwgoosb","...owkrwwkrwoosb","...owkkwwkkwoosb","....owwkwwwo.osb","....owkwkwwo..o.",".....oowwoo...y.","...oowwwwwwoo.o.","..owgowkwwogwwo.","..ow.owkwwow.oo.","..oo.oowwwoo....",".....owwoowwo...","....owgo..owgo..","...owggo..owggo.","...oooo....oooo."],
  skeleton2:[".....oooooo.....","....owwwwwgo..s.","...owwwwwwwgoosb","...owkrwwkrwoosb","...owkkwwkkwoosb","....owwkwwwo.osb","....owkwkwwo.osb",".....oowwoo...o.","...oowwwwwwoo.y.","..owgowkwwogwwo.","..oo.owkwwow.oo.",".....oowwwoo....","....owgo.owwo...","...owggo..owgo..","...oooo...owggo.","..........oooo.."],
  knight:["...oo.orro.oo.l.","..olooaRRaoolola","..olllaaaaallola","...ooalddlaoo.la","...oaadrrdaao.la","...oalddddlao.la","....ooaaaaao..y.","..olaoayyaaaloa.",".olllaaaaaalalo.",".oR.oaaayaaa.ao.",".oR.oaaaaaaaoo..",".oR.oaaaddaa....","..o.oalaoalao...","....oadao.adao..","...oodddo.odddo.","...ooooo..ooooo."],
  knight2:["...oo.orro.oo...","..olooaRRaool.l.","..olllaaaaallola","...ooalddlaoo.la","...oaadrrdaao.la","...oalddddlao.la","....ooaaaaao..la","..olaoayyaaalo.y",".olllaaaaaalalo.",".oR.oaaayaaa.ao.",".oR.oaaaaaaaoo..",".oR.oaaaddaa....","..o.oadaoalao...","...oodddo.adao..","...ooooo..odddo.","..........ooooo."],
  wizard:[".......ooo...o..","......opllo.oco.",".....oplpppoocwo","....oplppppooco.","...oplpppppo.ob.",".oooyyyyyyyooob.","ooookkkkkkkooob.","..okyykkyyko.ob.","....okkkkko..ob.","...ooplpppoooob.","..oplpppppppoob.","..oppppyppppbob.","..oppppypppp.ob.",".odppppyppppdob.",".odddddydddddob.",".ooooooooooooo.."],
  wizard2:[".......ooo...w..","......opllo.oco.",".....oplpppoowco","....oplppppooco.","...oplpppppo.ob.",".oooyyyyyyyooob.","ooookkkkkkkooob.","..okyykkyyko.ob.","....okkkkko..ob.","...ooplpppoooob.","..oplpppppppoob.","..oppppyppppbob.",".odppppypppp.ob.",".odppppyppppdob.",".odddddydddddob.",".ooooooooooooo.."],
  vampire:["....oooooooo....","...okkkkkkkko...","..okksskksskko..","..oksrssssrsko..","..okssssssssko..",".oorksswwsskrro.","orRrkoSssSokrrRo","orRrkoywwyokrrRo","orRrkdkwwkdkrrRo","orRrkdkkkkdkrrRo","orRrkdkkkkdkrrRo",".orRkdkkkkdkrRo.",".orRkdk..kdkrRo.","..orkdk..kdkro..","..ookko..okkoo..","....ooo..ooo...."],
  vampire2:["....oooooooo....","...okkkkkkkko...","..okksskksskko..","..oksrssssrsko..","..okssssssssko..","oorkksswwsskkroo","orRrkoSssSokrrRo","orRrkoywwyokrrRo","orRrkdkwwkdkrrRo","orRrkdkkkkdkrrRo",".orRkdkkkkdkrRo.",".orRkdkkkkdkrRo.","..orkdk..kdkro..","..orkdk..kdkro..","...okko..okko...","...oooo..oooo..."],
  fairy:[".bb...oooo...bb.","bcwb.ohhhho.bwcb","bwwbohhsshhobwwb",".bwwbosessobwwb.","..bwboosssobwbb.","..bcbooppoobcb..",".bwwboppppobwwb.","..bb.oppppo.bb..",".....oppPpo.....","....opppPppo....","....opPppPpo....",".....ooppoo.....","......os.so.....","......oo.oo.....","................","................"],
  fairy2:["......oooo......",".....ohhhho.....","..b.ohhsshh.b...",".bcwosessoswcb..","bwwwboosssobwwwb","bwwwbooppoobwwwb",".bwwboppppobwwb.","..bb.oppppo.bb..",".....oppPpo.....","....opppPppo....","....opPppPpo....",".....ooppoo.....",".....os..so.....",".....oo..oo.....","................","................"],
  chest:["................","................","..oooooooooooo..",".oywwyyyyyyyyYo.",".oyllbbbbbbllYo.",".oybbbbbbbbbbYo.",".oyddddddddddYo.",".oyyyyywwyyyyYo.",".oooooooooooooo.",".oybbboyyobbbyo.",".oybbboyyobbbyo.",".oybbboooobbbyo.",".oyddddddddddYo.",".oyYYYYYYYYYYYo.","..oooooooooooo..","................"],
  dragon:["..........oo........oo..........",".........owgo......ogwo.........","..........owgoooooogwo..........",".woo.......owollllowo.......oow.",".olrooMM....odlllldo....MMoorlo.",".mMMlrooMM.odrllllrdo.MMoorlMMm.","oMMmMMlromodoodrrdoodomorlMMmMMo","oMmMdmMMloodyworrowydoolMMmdMmMo","omMMdMMmMrodrrllllrrdorMmMMdMMmo","oMMmdMmMdmlodofrrfodolmdMmMdmMMo",".omMdmMMdMModwowwowdoMMdMMmdMmo.",".oMMmdMmdMmMoowoowooMmMdmMdmMMo.","..omMdmMdmModdddddddoMmdMmdMmo..","..oMMmMMdModlrrrrrrldoMdMMmMMo..","...omMMmModlrYYYYYYrldoMmMMmo...","....oMmMModlrYyyyyYrldoMMmMo....",".....oMMorllrYYYYYYrllroMMo.....","......oorrdlrYyyyyYrldrroo......",".......odrdlrYYYYYYrldrdo.......","......owdworrYyyyyYrrowdwo......",".......owoodrYYYYYYrdoowo.......","..........odrYyyyyYrdo....dd....","..........odrYYYYYYrdo...drrdo..",".........orldYyyyyYdlro.droorwo.",".........orrdYYYYYYdrrodro..oo..","........orrdodrrrrdodrroo.......","........odrdoooooooodrdo........",".......orrddo......oddrro.......","......owdwdwo......owdwdwo......",".......ooooo........ooooo.......","................................","................................"],
  dragon2:["..........oo........oo..........",".........owgo......ogwo.........","..........owgoooooogwo..........","...........owollllowo...........","............odlllldo............","...........odrllllrdo...........","..........odoodrrdoodo..........","..........odyworrowydo..........","..........odrrllllrrdo..........","....MMmooorodofrrfodorooomMM....","..mMooolrlModwfwwfwdoMlrloooMm..","omoorlrmMMmMoowyywooMmMMmrlroomo","worlMMmMdmModdddddddoMmdMmMMlrow","olmMMdMMdModlrrrrrrldoMdMMdMMmlo","omMMmdMmdodlrYYYYYYrldodmMdmMMmo","oMMmMdmMdodlrYyyyyYrldodMmdMmMMo",".omMMdMMorllrYYYYYYrllroMMdMMmo.",".oMMmdMorrdlrYyyyyYrldrroMdmMMo.","..omMMmodrdlrYYYYYYrldrdomMMmo..","..oMMmowdworrYyyyyYrrowdwomMMo..","...omMMowoodrYYYYYYrdoowoMMmo...","....oMmMo.odrYyyyyYrdo.oMmMo....",".....ooo.orlrYYYYYYrlro.ooo.....",".........orrdYyyyyYdrro..dd.....","........orrddYYYYYYddrrodrrd....","........odrdodrrrrdodrdoroordo..",".......orrddooooooooddrro..orwo.","......owdwdwo......owdwdwo..oo..",".......ooooo........ooooo.......","................................","................................","................................"],
  wisp:[".......c........","......cwc.......",".....ccwwc......","....bcccwcb.....","...bbccwwwcb....","..bbccwwwwwcb...","..bcwwecwwecb...","..bcwwecwwecb...","..bccwwwwwwcb...","...bcccwwccb....","...bbccccccb....","....bbccccb.....",".....b.bcb......","......b.b.......","........b.......","................"],
  wisp2:["........c.......",".......cwc......","......ccwcc.....","....bbccwccb....","...bccwwwwcb....","..bbccwwwwwcb...","..bcwwecwwecb...","..bcwwecwwecb...","..bccwwwwwwcb...","...bcccwwccb....","....bccccccb....",".....bbccbb.....","......b..b......",".....b...b......","................","................"],
  ghoul:["................","................","....oooooooo....","...olssssssdo...","..olsrskksrsdo..","..olssskksssdo..","...odskkkksdo...","..oooodssdoooo..",".olssobbbbsslo..",".osddobBBbdsso..",".ooo.obBBbo.oo..","....oobbbboo....","...odbo..obdo...","..ossso..ossso..","..oooo....oooo..","................"],
  ghoul2:["................","................","................","....oooooooo....","...olssssssdo...","..olsrskksrsdo..","..olssskksssdo..","...odskkkksdo...",".oooodssssdoooo.","olssoobBBboosslo","osdd.obBBbo.ddso",".oo..obbbbo..oo.","...odbo..obdo...","...osso..osso...","...ooo....ooo...","................"],
  ghoul_b:["................","................","................","................","................","................","................","................","................",".....oooooo.....","...ooodmmddoo...","..odmmdmmddmdo..",".odddmmmmdddddo.","ooddddddddddddoo",".oooooooooooooo.","................"],
  wasp:[".oo..........oo.","owwo........owwo","owcwo..oo..owcwo",".owcwoorroowcwo.","..ooworrrrowoo..","....oorrrroo....","....ooyyyyoo....","....ookkkkoo....","....ooyyyyoo....","....ookkkkoo....",".....ooyyoo.....","......okko......","......o..o......",".......oo.......","................","................"],
  wasp2:["................","................","......oooo......",".....oorroo.....","..oooorrrroooo..",".owwcorrrrocwwo.","owccwoyyyyowccwo",".oocwokkkkowcoo.","....ooyyyyoo....","....ookkkkoo....",".....ooyyoo.....","......okko......",".......oo.......","................","................","................"],
  treant:["....oooooooo....","..oollggggddoo..",".ollggggggggddo.",".olgggggggggddo.","oolgddggggddgdoo","olggoykggkyoggdo","olggoyyggyyoggdo",".odggggggggggdo.","..oodgokkogdoo..","...ooodbbdooo...","..oboobbbboobo..",".obbo.obbo.obbo.","..oo..obbo..oo..",".....obbbbo.....","....obboobbo....","...oooo..oooo..."],
  treant2:["....oooooooo....","..oollggggddoo..",".ollggggggggddo.",".olgggggggggddo.","oolgddggggddgdoo","olggoykggkyoggdo","olggoyyggyyoggdo",".odggggggggggdo.","..oodgokkogdoo..","..oooodbbdoooo..",".obboobbbboobbo.","..oo..obbo..oo..",".....obbbbo.....","....obbo.obbo...","...oooo...obbo..","..........oooo.."],
  darkeye:["................","....oooooooo....","..ooppllllppoo..",".opplwwwwwwlppo.",".oplwwrrrrwwlpo.","oplwwrrkkrrwwlpo","oplwwrrkwrrwwlpo","oplwwrrkkrrwwlpo",".oplwwrrrrwwlpo.",".opplwwwwwwlppo.","..oodppllppdoo..","...ooddddddoo...","....op.oo.po....","...op..oo..po...",".......oo.......","................"],
  darkeye2:["................","....oooooooo....","..ooppllllppoo..",".opplppppppdppo.",".oplppppppppdpo.","oplppppppppppdpo","opoooooooooooodo","oplddddddddddpdo",".oplddddddddppo.",".opplddddddpppo.","..oodppppppdoo..","...ooddddddoo...","....op.oo.po....","....o..oo..o....","................","................"],
  mantrap:[".....oooooo.....","...oorrrrrroo...","..orrlrrrrrrro..",".orrrwrrrrwrrro.",".orrrwwkkwwrrro.",".orrkwwkkwwkrro.","..ookkkkkkkkoo..","...oorrrrrroo...","....ooggggoo....","..oogggddgggoo..",".ogggooddoogdgo.",".ogdo.oddo.ogdo.","..oo..oddo..oo..","....ooddddoo....","...ooddddddoo...","...oooooooooo..."],
  mantrap2:["................","....oooooooo....","..oorrrrrrrroo..",".orrlrrrrrrrrro.",".orrwrrkkrrwrro.",".orrrwwkkwwrrro.","..ookkkkkkkkoo..","...oorrrrrroo...","....ooggggoo....",".ooggggddggggoo.","ogggoooddooogdgo",".odo..oddo..odo.","......oddo......","....ooddddoo....","...ooddddddoo...","...oooooooooo..."],
  hslime:["................","................","......oooo......","....oollssso....","...olwwlssssso..","..olwlssssssddo.","..olssssssssddo.",".oossssssssddoo.",".osssweesweesdo.",".osssweesweesdo.",".ossssssssssddo.",".odssssssssdddo.",".ooddssssddddoo.","..ooddddddddoo..","....oooooooo....","................"],
  hslime2:["................","................","................","................",".....oooooo.....","...oollllsssoo..","..olwwlssssssso.",".oollssssssssddo",".osssweesweesdo.",".osssweesweesdo.",".ossssssssssddo.","oossssssssssddoo","ooddssssssssddoo",".ooddddddddddoo.","..oooooooooooo..","................"],
  gold_armor:[".....oooooo.....","....oyyyyyYo....","...oywwyyyyYo...","...oyyykkkyYo...","...oYykrrkyYo...","....ooyyyyoo....","..ooyyyyyyyyoo..",".oywyyyyyyyYyyo.",".oY.oyywwyy.oYo.",".oY.oyyyyyY.oYo.","..o.oYYooYY.o.o.","....oyyooyyo....","....oYYooYYo....","...oYYo..oYYo...","...oKKo..oKKo...","...ooo....ooo..."],
  gold_armor2:[".....oooooo.....","....oyyyyyYo....","...oywwyyyyYo...","...oyyykkkyYo...","...oYykrrkyYo...","....ooyyyyoo....","..ooyyyyyyyyoo..",".oywyyyyyyyYyyo.",".oo.oyywwyy.oYo.","....oyyyyyY.oYo.","....oYYooYY.o.o.","...oyyo.oyyo....","...oYYo..oYYo...","...oKKo..oYYo...","...ooo...oKKo...",".........ooo...."],
  lady_armor:["......orrr......","....oohhhhoo....","...ohwhhhhHho...","..oHssessessHo..","..oHssssssssHo..","....ooSsssSoo...","..oraoohhhhaoo..",".orrrohhwhhrrro.",".or..ohhhhh.rro.",".oo..orrrro..oo.","....orrrrrro....","...orrroorrro...","...oHho..oHho...","...oHho..oHho...","...orro..orro...","...ooo....ooo..."],
  lady_armor2:["......orrr......","....oohhhhoo....","...ohwhhhhHho...","..oHssessessHo..","..oHssssssssHo..","....ooSsssSoo...","..oraoohhhhaoo..",".orrrohhwhhrrro.",".oo..ohhhhh.rro.",".....orrrro..oo.","....orrrrrro....","...oHhorrrro....","...oHho..oHho...","...orro..oHho...","...ooo...orro...",".........ooo...."],
  scorpion:["........oooo....",".......oyrryo...","..oo..oyy..oyo..",".orro.oo....oyo.","or..ro......oyo.","or..ro..oo..oyo.",".orro.orrrrooyo.","..oororrrrrrooo.","..orrrrrrrrrro..",".oorrkrrrrkrroo.","oro.orrrrrro.oro","oo.ororrrroro.oo","...oo.oroo.oo...","..oo..oooo..oo..","................","................"],
  scorpion2:[".......oooo.....","......oyrryo....","..oo..oyy.oyo...","or..rooo...oyo..","or..ro.....oyo..",".orro..oo..oyo..","..oororrrrooyo..","..orrrrrrrrrroo.",".oorrkrrrrkrroo.","oro.orrrrrro.oro","oo..orrrrrro..oo","..oororrrroroo..","..oo..oooo..oo..","................","................","................"],
  bat:["................",".oo..........oo.","opppoo....oopppo","opPpppoooopppPpo",".opPppprrpppPpo.","..opPprkkrpPpo..","...ooprwwrpoo...","....ooppppoo....",".....o.oo.o.....","................","................","................","................","................","................","................"],
  bat2:["................","................",".....oo..oo.....","....oppppppo....","...opprkkrppo...","..oopprwwrppoo..",".opPppppppppPpo.","opPpppoooopppPpo","opp.oo....oo.ppo",".oo..........oo.","................","................","................","................","................","................"],
  npc_elder:["....oooooooo....","...owwwwwwwwo...","..owwsssssswwo..","..owssessesswo..","..owsssssssswo..","..ooowwwwwwooo..","....oowwwwoo....","..oooggggggooo..",".oggggywwyggggo.",".os..gggggg..so.",".oo..gggggg..oo.","....oggddggo....","....oggddggo....","....okko.kko....","....oooo.ooo....","................"],
  npc_shop:[".....oooooo.....","....obbbbbbo....","...obbssssbbo...","...obsessesso...","...obssssssbo...","....oossssoo....","..ooorrrrrrooo..",".orrrryyyyrrrro.",".os..ryyyyr..so.",".oo..ryyyyr..oo.","....orrrrrro....","....oddo.ddo....","....okko.kko....","....oooo.ooo....","................","................"],
  npc_inn:["....oooooooo....","...owwwwwwwwo...","..owwsssssswwo..","..owssessesswo..","..owsssssssswo..","...ooSssssSoo...","..oooppppppooo..",".opppwwwwwwpppo.",".os..pwwwwp..so.",".oo..pwwwwp..oo.","....oppppppo....","...oppPppPppo...","....okko.kko....","....oooo.ooo....","................","................"],
};
const PAL_PLAYER={"o":"#141824","h":"#9a4f1f","H":"#5e2b0d","m":"#d4823b","g":"#38bdf8","w":"#ffffff","y":"#facc15","Y":"#ca8a04","s":"#f5c694","S":"#c98f5c","e":"#1e293b","b":"#2563eb","B":"#1d4ed8","d":"#1e3a8a","a":"#93c5fd","k":"#78350f","K":"#3b1806"};
const PAL_FAIRY={"o":"#3b1d4a","w":"#ffffff","c":"#a5f3fc","b":"#38bdf8","h":"#fde047","s":"#ffe4c4","p":"#f472b6","P":"#db2777","e":"#1e293b"};
const PAL_CHEST={"o":"#1c0f05","b":"#a1551c","l":"#d4863c","d":"#5e2d0a","y":"#facc15","Y":"#b45309","w":"#fef9c3"};
const PAL_LCHEST={"o":"#141824","b":"#64748b","l":"#94a3b8","d":"#334155","y":"#facc15","Y":"#a16207","w":"#f8fafc"};
const PAL_NPCS={"elder":{"o":"#141824","w":"#f1f5f9","s":"#f5c694","e":"#1e293b","g":"#16a34a","d":"#14532d","y":"#facc15","k":"#78350f"},"shop":{"o":"#141824","b":"#78350f","s":"#f5c694","e":"#1e293b","r":"#dc2626","y":"#facc15","d":"#334155","k":"#451a03"},"inn":{"o":"#141824","w":"#fef3c7","s":"#f5c694","S":"#c98f5c","e":"#1e293b","p":"#ec4899","P":"#be185d","k":"#78350f"}};
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function makeSprite(rows,pal,scale=1){
  const h=rows.length,w=rows[0].length,c=mkCanvas(w*scale,h*scale),g=c.getContext('2d');
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const ch=rows[y][x];
    if(ch&&ch!=='.'&&pal[ch]){g.fillStyle=pal[ch];g.fillRect(x*scale,y*scale,scale,scale)}
  }
  return c;
}
function flashOf(c){
  const d=mkCanvas(c.width,c.height),g=d.getContext('2d');
  g.drawImage(c,0,0);g.globalCompositeOperation='source-in';
  g.fillStyle='#fff';g.fillRect(0,0,d.width,d.height);return d;
}

const IMG={};
function buildImages(){
  const p=r=>makeSprite(SPR[r],PAL_PLAYER);
  IMG.player={down:[p('pD1'),p('pD2')],up:[p('pU1'),p('pU2')],side:[p('pS1'),p('pS2')]};
  for(const k in ET){
    const d=ET[k],f=[makeSprite(SPR[d.spr],d.pal)];
    if(SPR[d.spr+'2'])f.push(makeSprite(SPR[d.spr+'2'],d.pal));
    IMG[k]={f,w:f.map(flashOf)};
    if(SPR[d.spr+'_b'])IMG[k].burrow=makeSprite(SPR[d.spr+'_b'],d.pal);
  }
  IMG.fairy=[makeSprite(SPR.fairy,PAL_FAIRY),makeSprite(SPR.fairy2,PAL_FAIRY)];
  IMG.chest=makeSprite(SPR.chest,PAL_CHEST);
  IMG.lchest=makeSprite(SPR.chest,PAL_LCHEST);
  IMG.npc={
    elder:makeSprite(SPR.npc_elder,PAL_NPCS.elder),
    shop:makeSprite(SPR.npc_shop,PAL_NPCS.shop),
    inn:makeSprite(SPR.npc_inn,PAL_NPCS.inn),
  };
}

// ================= タイル描画 =================
const TILE={};
function tileCanvas(type,frame){
  const c=mkCanvas(16,16),g=c.getContext('2d'),R=mulberry32(1000+type*31+frame*7);
  const r=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const speck=(cols,n)=>{for(let i=0;i<n;i++)r(R()*16|0,R()*16|0,1,1,cols[R()*cols.length|0])};
  const circ=(x,y,rad,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fill()};
  const tri=(pts,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill()};
  const grass=()=>{r(0,0,16,16,'#2e7d32');speck(['#43a047','#1b5e20','#388e3c'],30)};
  const sand=()=>{r(0,0,16,16,'#d6b26a');speck(['#c49a50','#e6c98a'],28)};
  const swamp=()=>{r(0,0,16,16,'#364d3b');speck(['#283a2c','#4c6b4f','#59436b'],26);r(3,5+frame,3,1,'#6d5a82');r(10,11-frame,3,1,'#4d7c59')};
  const floor=()=>{r(0,0,16,16,'#4a4a56');r(0,0,16,1,'#33333d');r(0,8,16,1,'#33333d');r(0,0,1,8,'#33333d');r(8,8,1,8,'#33333d');speck(['#58586a','#3e3e4a'],10)};
  const wall=()=>{r(0,0,16,16,'#6e6e7c');for(let row=0;row<4;row++){const y=row*4;r(0,y+3,16,1,'#40404a');const off=row%2?4:0;for(let x=off;x<16;x+=8)r(x,y,1,3,'#40404a')}speck(['#82828f'],10)};
  const water=()=>{r(0,0,16,16,'#1f4fc2');speck(['#2459d6'],12);for(let i=0;i<4;i++){const y=(i*4+frame*2)%16,x=(i*5+frame*3)%12;r(x,y,4,1,'#6b9bff')}};
  const rock=()=>{r(0,0,16,16,'#7b6a52');speck(['#6a5a44','#8c7a60'],16);tri([0,16,8,1,16,16],'#9a9a9a');tri([8,1,16,16,8,16],'#666');tri([8,1,5.5,6,10.5,6],'#eee')};
  const tree=()=>{grass();r(7,11,3,5,'#6d4c2a');circ(8,7,6.5,'#14501a');circ(7,6,4.5,'#1f7a28');r(5,4,2,1,'#3fa34d');r(9,6,1,1,'#3fa34d');r(6,8,1,1,'#3fa34d')};
  switch(type){
    case T.GRASS:grass();break;
    case T.SWAMP:swamp();break;
    case T.FLOWER:grass();for(const [x,y,col] of [[3,4,'#ff5c8a'],[11,3,'#ffe066'],[7,10,'#ffffff'],[12,12,'#ff5c8a']]){r(x-1,y,3,1,col);r(x,y-1,1,3,col);r(x,y,1,1,'#ffd000')}break;
    case T.TREE:tree();break;
    case T.BEE_TREE:tree();r(10,9,3,3,'#ca8a04');r(10,10,3,1,'#fde047');r(11,11,1,1,'#451a03');break;
    case T.DEAD_TREE:
      grass();
      r(7,8,3,7,'#5c4033');r(8,9,1,6,'#785a46');
      r(4,6,3,2,'#5c4033');r(3,4,2,2,'#6e503d');
      r(10,5,3,2,'#5c4033');r(12,3,2,2,'#6e503d');
      r(7,4,2,4,'#5c4033');r(6,2,2,2,'#785a46');
      break;
    case T.ROCK:rock();break;
    case T.SAND:sand();break;
    case T.CACTUS:sand();r(7,3,3,12,'#2e8b3a');r(3,6,2,5,'#2e8b3a');r(3,10,4,2,'#2e8b3a');r(11,5,2,5,'#2e8b3a');r(10,9,3,2,'#2e8b3a');r(8,3,1,11,'#4fbf5a');break;
    case T.WATER:water();break;
    case T.BRIDGE:water();r(0,3,16,10,'#8d5a2b');for(let x=0;x<16;x+=4)r(x,3,1,10,'#5d3a1a');r(0,3,16,1,'#c08040');r(0,12,16,1,'#4a2c10');break;
    case T.WALL:wall();break;
    case T.FLOOR:floor();break;
    case T.CAVE:rock();r(4,9,8,7,'#000');circ(8,9,4,'#000');break;
    case T.GRAVE:grass();r(5,6,6,9,'#9e9e9e');circ(8,6,3,'#9e9e9e');r(7,5,2,7,'#5c5c5c');r(6,7,4,1,'#5c5c5c');r(4,14,8,2,'#6b6b6b');break;
    case T.DOOR:wall();r(3,3,10,13,'#4a2a0c');r(4,4,8,12,'#7a4a1c');r(8,4,1,12,'#4a2a0c');r(10,10,1,1,'#f5c542');r(5,10,1,1,'#f5c542');break;
    case T.CHURCH_DOOR:wall();r(3,3,10,13,'#1e1b2e');r(4,4,8,12,'#312e4a');r(7,5,2,6,'#facc15');r(5,7,6,1,'#facc15');break;
    case T.TOWER_DOOR:wall();r(3,2,10,14,'#1e293b');r(4,3,8,13,'#38bdf8');r(5,4,6,11,'#0f172a');r(7,7,2,3,'#7dd3fc');break;
    case T.STAIRS:floor();['#9a9aa8','#7a7a88','#5a5a66','#3a3a44','#1a1a22'].forEach((col,i)=>r(2,1+i*3,12,2,col));break;
    case T.HOUSE:r(0,0,16,16,'#8b5a2b');for(let y=0;y<16;y+=4)r(0,y,16,1,'#5e3b1a');speck(['#9c6a38'],10);break;
    case T.ROOF:r(0,0,16,16,'#991b1b');for(let y=0;y<16;y+=4){r(0,y+3,16,1,'#5c0f0f');for(let x=(y%8?4:0);x<16;x+=8)r(x,y,1,3,'#5c0f0f')}speck(['#b91c1c'],12);break;
    case T.SIGN:grass();r(7,10,2,5,'#5e3b1a');r(3,3,10,8,'#a16207');r(4,4,8,6,'#d99b43');r(5,5,6,1,'#5e3b1a');r(5,7,5,1,'#5e3b1a');break;
    default:r(0,0,16,16,'#000');
  }
  return c;
}
function tileImg(type,frame){
  const f=(type===T.WATER||type===T.BRIDGE||type===T.SWAMP)?frame:0,k=type+'_'+f;
  return TILE[k]||(TILE[k]=tileCanvas(type,f));
}
