window.STORY=window.STORY||{};
// *words* = bold only, **words** = bold + yellow (like the highlights in the part before)
window.STORY.grace=[
{join:true},
{t:'So where are the largest AI data centers located in the US? The US has *77 large AI data centers across 29 states*.',l:'1 square = 1 state · 1 icon = 1 data center'},
{t:'Texas has twice as many as any other state with 14 centers. Ohio and Virginia tied in second with 7 large AI data centers each. Texas, Ohio and Virginia together hold more than a third of all US sites.',l:'1 square = 1 state · 1 icon = 1 data center'},
{t:'To create all of the energy to fuel data centers, we need power plants. Most data centers draw power from the public grid, supplied by plants like these. Today, *13 power plants in 7 states* supply electricity to large AI data centers.'},
{t:'But some AI companies don’t rely on the grid. They build ‘captive’ power plants: private plants built specifically to power their own sites. Seven large AI data centers already sit right next to one, in Texas, Indiana, Virginia, Georgia, Tennessee and Mississippi.'},
{t:'More and more AI companies are building captive plants to power their sites. And every new data center, captive or not, adds to the demand for electricity. Data centers count as business customers, so **how much electricity are businesses using?**'},
{t:'Businesses used the most electricity in Texas, California, Florida and Virginia in 2025. From 2024 to 2025, business use grew 10% in Virginia and 14% in Ohio.'},
{t:'So where does all this electricity come from? Power plants make it, and plants that burn fossil fuels release emissions. In 2025, power plants in Texas, Ohio and Virginia, the three states with the most large AI data centers, released about *290 million metric tons of CO₂*.',l:'All power plants in each state, not only plants built for data centers',fade:true},
{t:'Texas alone accounted for about 194 million metric tons of CO₂, about three times Ohio and six times Virginia. Power plants also release other pollutants, like NOx and SO₂, and Texas led all three.',scale:true,fade:true},
{t:'So how much of this pollution comes from the plants that power data centers? The EPA’s Clean Air Markets Program tracks emissions from more than a thousand US power plants. EPA measures emissions directly at power plant smokestacks.',l:'All 77 large AI data centers',fade:true},
{t:'Of the 77 large AI data centers, 18 have their own documented gas plant or backup generators.',l:'Bright icon = data center with its own documented power source (18 of 77)'},
{t:'Of the 17 operating power units Global Energy Monitor lists as serving US data centers in some way, **only 2 plants appear in EPA records**: one in Freestone, Texas, and one in Middletown, Ohio. These are big plants that serve the grid but also supply data centers.',l:'Only 2 plants linked to data centers appear in EPA emissions records'},
{t:'In 2025, these two plants emitted about 3.5 million metric tons of CO₂. They are the only data-center-linked plants whose emissions are reported to the EPA at all.',l:'Only 2 plants linked to data centers appear in EPA emissions records'},
{t:'One reason is how the EPA decides what to track. Its programs cover large fossil fuel units bigger than 25 megawatts that produce electricity for sale to the grid. Both recorded plants sell power to the grid as well as to data centers. A private plant that only feeds its own data center can fall outside those rules.',l:'Only 2 plants linked to data centers appear in EPA emissions records'},
{t:'Data centers are driving dozens of gigawatts of new gas capacity. Yet the plants built specifically for them are *almost entirely missing from the record*.',slow:true},
{t:'The harm falls hardest on the people who live near these plants. For the ones built to power AI, there is often **no record of what they are breathing**.',slow:true},
{res:true,slow:true} // last step: resources list (markup in index.html <template id="resources">) on the plain grid
];
