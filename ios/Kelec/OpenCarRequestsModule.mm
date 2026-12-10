//
//  OpenCarRequestsModule.mm
//  Kelec
//
//  Turbo Module "OpenCarRequests" (spec: src/specs/NativeOpenCarRequests.ts, registered by `codegenConfig` in package.json).
//  ObjC++ because the module has to return its C++ JSI class; the logic is in OpenCarRequests.swift.
//  The event `onOpenCarRequested` comes from the generated base class (NativeOpenCarRequestsSpecBase).
//

#import <KelecSpec/KelecSpec.h>

// Kelec-Swift.h declares ReactNativeDelegate (subclass of RCTDefaultReactNativeFactoryDelegate) and imports its
// module with @import, which is ignored in ObjC++ (C++ modules are off): import the superclass header first.
#import <React-RCTAppDelegate/RCTDefaultReactNativeFactoryDelegate.h>
#import "Kelec-Swift.h"

@interface OpenCarRequestsModule : NativeOpenCarRequestsSpecBase <NativeOpenCarRequestsSpec, OpenCarRequestsListener>
@end

@implementation OpenCarRequestsModule

+ (NSString *)moduleName
{
  return @"OpenCarRequests";
}

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

- (instancetype)init
{
  if (self = [super init]) {
    [OpenCarRequests setListener:self];
  }
  return self;
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:(const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeOpenCarRequestsSpecJSI>(params);
}

// OpenCarRequestsListener, called on the main queue
- (void)openCarRequested
{
  [self emitOnOpenCarRequested];
}

- (void)consume:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [OpenCarRequests consume:^(NSString *_Nullable vin) {
    resolve(vin);
  }];
}

@end
