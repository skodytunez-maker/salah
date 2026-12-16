export async function voiceToken(kit,config,room,{identity,publish}){
 const token=new kit.AccessToken(config.key,config.secret,{identity,ttl:45});
 token.addGrant({roomJoin:true,room:'radio-'+room,canSubscribe:true,canPublish:publish,canPublishData:false,
  canPublishSources:publish?[kit.TrackSource.MICROPHONE]:[],canUpdateOwnMetadata:false,roomAdmin:false,roomCreate:false});
 return token.toJwt();
}
