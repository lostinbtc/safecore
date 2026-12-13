// Change is explicit even when the address was pinned.
module.exports=async page=>{
 if(await page.locator('#change-receive-coin').count())await page.locator('#change-receive-coin').click();
 else await page.locator('[data-nav=receive]').click();
 await page.locator('#receive-coin').waitFor();
};
