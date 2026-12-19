//
//  RNSharedWidgetModule.mm
//  Kelec
//
//  Turbo Module "RNSharedWidget" (spec: src/specs/NativeRNSharedWidget.ts, registered by `codegenConfig` in package.json).
//  ObjC++ because the module has to return its C++ JSI class; the logic is in RNSharedWidget.swift.
//

#import <KelecSpec/KelecSpec.h>

// Kelec-Swift.h declares ReactNativeDelegate (subclass of RCTDefaultReactNativeFactoryDelegate) and imports its
// module with @import, which is ignored in ObjC++ (C++ modules are off): import the superclass header first.
#import <React-RCTAppDelegate/RCTDefaultReactNativeFactoryDelegate.h>
#import "Kelec-Swift.h"

@interface RNSharedWidgetModule : NSObject <NativeRNSharedWidgetSpec>
@end

@implementation RNSharedWidgetModule

+ (NSString *)moduleName
{
  return @"RNSharedWidget";
}

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:(const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeRNSharedWidgetSpecJSI>(params);
}

- (void)setData:(NSString *)key
          value:(NSString *)value
        resolve:(RCTPromiseResolveBlock)resolve
         reject:(RCTPromiseRejectBlock)reject
{
  if ([RNSharedWidget setData:key value:value]) {
    resolve(nil);
  } else {
    reject(@"usergroup_error", @"unable to open shared groups", nil);
  }
}

- (void)getData:(NSString *)key resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  resolve([RNSharedWidget getData:key]);
}

- (void)setCryptedData:(NSString *)key
                 value:(NSString *)value
               resolve:(RCTPromiseResolveBlock)resolve
                reject:(RCTPromiseRejectBlock)reject
{
  if ([RNSharedWidget setCryptedData:key value:value]) {
    resolve(nil);
  } else {
    reject(@"keychain_error", @"Failed to save data in the keychain", nil);
  }
}

- (void)getCryptedData:(NSString *)key resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  resolve([RNSharedWidget getCryptedData:key]);
}

- (void)clearCryptedData:(NSString *)key resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  if ([RNSharedWidget clearCryptedData:key]) {
    resolve(nil);
  } else {
    reject(@"keychain_error", @"Failed to delete data from the keychain", nil);
  }
}

- (void)refreshWidgets:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [RNSharedWidget refreshWidgets];
  resolve(nil);
}

- (NSString *)sha256Base64Url:(NSString *)value
{
  return [RNSharedWidget sha256Base64Url:value];
}

@end
