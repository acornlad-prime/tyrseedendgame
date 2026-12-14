// Keep the failing resource identity and scenario beside every browser error.
// HTTP failures do not emit requestfailed, and console text alone omits the URL.
export function attachBrowserDiagnostics(page,{width,errors,stage}) {
  const record=details=>errors.push({width,stage:stage(),pageUrl:page.url(),...details});
  page.on('pageerror',error=>record({kind:'runtime',message:error.message,stack:error.stack}));
  page.on('console',message=>{
    if(message.type()==='error')record({kind:'console',message:message.text(),...message.location()});
  });
  page.on('response',response=>{
    if(response.status()>=400){
      const request=response.request();
      record({kind:'http',url:response.url(),status:response.status(),statusText:response.statusText(),method:request.method(),resourceType:request.resourceType()});
    }
  });
  page.on('requestfailed',request=>record({kind:'request',url:request.url(),method:request.method(),resourceType:request.resourceType(),message:request.failure()?.errorText||'Request failed'}));
}
