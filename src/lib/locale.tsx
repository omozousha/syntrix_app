import { createContext, useContext, type ReactNode } from 'react';

export type AppLocale = 'en' | 'id';

export type LocaleKey =
  | 'about.access'
  | 'about.appDescription'
  | 'about.appVersion'
  | 'about.close'
  | 'about.info'
  | 'about.model'
  | 'about.osVersion'
  | 'about.platform'
  | 'about.securityPatch'
  | 'about.subtitle'
  | 'about.title'
  | 'activity.loadingComponents'
  | 'activity.loadingSession'
  | 'activity.preparingAccess'
  | 'activity.preparingComponents'
  | 'app.asset'
  | 'app.dashboard'
  | 'app.device'
  | 'app.live'
  | 'app.now'
  | 'app.pop'
  | 'app.regionValidator'
  | 'app.scan'
  | 'app.search'
  | 'app.skipToContent'
  | 'app.settings'
  | 'app.synced'
  | 'app.validator'
  | 'asset.backOpen'
  | 'asset.deviceList'
  | 'asset.emptyDeviceFilter'
  | 'asset.emptyDevicePop'
  | 'asset.emptyDevicePopDescription'
  | 'asset.emptyPop'
  | 'asset.loading'
  | 'asset.loadingDescription'
  | 'asset.overview'
  | 'asset.popDetail'
  | 'asset.popNotSelected'
  | 'asset.popSelected'
  | 'asset.searchDevice'
  | 'asset.searchDeviceType'
  | 'asset.searchPop'
  | 'asset.statusAll'
  | 'asset.statusPending'
  | 'asset.statusQueue'
  | 'asset.statusRejected'
  | 'asset.statusUnvalidated'
  | 'asset.statusValid'
  | 'asset.type'
  | 'asset.typeCount'
  | 'asset.unit'
  | 'asset.unitCount'
  | 'asset.updated'
  | 'camera.capture'
  | 'camera.directUnavailable'
  | 'camera.evidence'
  | 'camera.fallback'
  | 'camera.fallbackError'
  | 'camera.gps'
  | 'camera.locationUnavailable'
  | 'camera.processFailed'
  | 'camera.torch'
  | 'camera.watermark'
  | 'dashboard.actionNeeded'
  | 'dashboard.assetOverview'
  | 'dashboard.lastSync'
  | 'dashboard.lastSubmit'
  | 'dashboard.loadingBackend'
  | 'dashboard.mySubmissions'
  | 'dashboard.needsValidation'
  | 'dashboard.scopeSummary'
  | 'dashboard.totalDevice'
  | 'dashboard.totalPop'
  | 'dashboard.validated'
  | 'detail.address'
  | 'detail.assetUpdated'
  | 'detail.assetGroup'
  | 'detail.brand'
  | 'detail.capacity'
  | 'detail.closeGallery'
  | 'detail.closePreview'
  | 'detail.deviceGallery'
  | 'detail.deviceId'
  | 'detail.deviceName'
  | 'detail.gallery'
  | 'detail.galleryActions'
  | 'detail.galleryActionsDescription'
  | 'detail.galleryAvailable'
  | 'detail.galleryPartialLoadWarning'
  | 'detail.history'
  | 'detail.imageAttachments'
  | 'detail.installationDate'
  | 'detail.inventoryId'
  | 'detail.lastValidation'
  | 'detail.location'
  | 'detail.manufacturer'
  | 'detail.miniGallery'
  | 'detail.model'
  | 'detail.newOdpName'
  | 'detail.noGallery'
  | 'detail.noHistory'
  | 'detail.noPort'
  | 'detail.portActive'
  | 'detail.portBroken'
  | 'detail.portIdle'
  | 'detail.portReserved'
  | 'detail.portTotal'
  | 'detail.portUsed'
  | 'detail.capacityNetwork'
  | 'detail.odpDistribution'
  | 'detail.portUtilization'
  | 'detail.relationVendor'
  | 'detail.topologySummary'
  | 'detail.topologySummaryDescription'
  | 'detail.qrIdentity'
  | 'detail.qrIdentityDescription'
  | 'detail.deviceType'
  | 'detail.portOdp'
  | 'detail.partialLoadWarning'
  | 'detail.readOnly'
  | 'detail.readOnlyDescription'
  | 'detail.requestStatus'
  | 'detail.saveFailed'
  | 'detail.saveFailedDescription'
  | 'detail.saveSuccess'
  | 'detail.saveSuccessDescription'
  | 'detail.savedToDownloads'
  | 'detail.splitterCapacity'
  | 'detail.validationDate'
  | 'detail.validator'
  | 'detail.validatedOdp'
  | 'language.description'
  | 'language.english'
  | 'language.indonesian'
  | 'language.title'
  | 'login.accessValidator'
  | 'login.email'
  | 'login.emailNotVerified'
  | 'login.emailUnverifiedDescription'
  | 'login.failed'
  | 'login.failedDescription'
  | 'login.hidePassword'
  | 'login.invalidCredentials'
  | 'login.invalidRole'
  | 'login.login'
  | 'login.password'
  | 'login.resetPassword'
  | 'login.sessionMissing'
  | 'login.showPassword'
  | 'login.verifying'
  | 'nav.about'
  | 'nav.logout'
  | 'nav.notifications'
  | 'nav.profile'
  | 'nav.settings'
  | 'notification.dataReady'
  | 'notification.priority'
  | 'notification.priorityDescription'
  | 'notification.popCoverage'
  | 'notification.sync'
  | 'onboarding.camera'
  | 'onboarding.cameraDescription'
  | 'onboarding.continue'
  | 'onboarding.draft'
  | 'onboarding.draftDescription'
  | 'onboarding.evidence'
  | 'onboarding.evidenceDescription'
  | 'onboarding.fieldValidator'
  | 'onboarding.location'
  | 'onboarding.locationDescription'
  | 'onboarding.notification'
  | 'onboarding.notificationDescription'
  | 'onboarding.priorityAlert'
  | 'onboarding.priorityAlertDescription'
  | 'onboarding.dndAccessRequired'
  | 'onboarding.permissionActive'
  | 'onboarding.permissionIncomplete'
  | 'onboarding.permissions'
  | 'onboarding.process'
  | 'onboarding.qr'
  | 'onboarding.qrDescription'
  | 'onboarding.ready'
  | 'onboarding.requestPermission'
  | 'onboarding.permissionProcessFailed'
  | 'onboarding.permissionActiveStatus'
  | 'onboarding.permissionPendingStatus'
  | 'onboarding.setup'
  | 'onboarding.sop'
  | 'onboarding.subtitle'
  | 'profile.account'
  | 'profile.accountInfo'
  | 'profile.assignedRegion'
  | 'profile.avatar'
  | 'profile.deleteAvatar'
  | 'profile.edit'
  | 'profile.email'
  | 'profile.fullName'
  | 'profile.identity'
  | 'profile.logout'
  | 'profile.role'
  | 'profile.security'
  | 'profile.title'
  | 'profile.updated'
  | 'profile.validationDone'
  | 'profile.accountDescription'
  | 'profile.avatarRemoved'
  | 'profile.avatarRemovedDescription'
  | 'profile.avatarTooLarge'
  | 'profile.avatarType'
  | 'profile.incomplete'
  | 'profile.nameRequired'
  | 'profile.save'
  | 'profile.saveDescription'
  | 'profile.saveFailed'
  | 'profile.saving'
  | 'profile.securityDescription'
  | 'profile.selectedFile'
  | 'qr.mismatch'
  | 'qr.mismatchDescription'
  | 'qr.notAccessibleDescription'
  | 'qr.notFoundDescription'
  | 'qr.otherRegionDescription'
  | 'qr.result'
  | 'qr.cameraActive'
  | 'qr.cameraMissing'
  | 'qr.cameraMissingDescription'
  | 'qr.cameraNotReady'
  | 'qr.cameraOpenFailed'
  | 'qr.cameraPermissionMissing'
  | 'qr.closeScanner'
  | 'qr.errorTitle'
  | 'qr.instruction'
  | 'qr.loadingData'
  | 'qr.loadingDataDescription'
  | 'qr.openingCamera'
  | 'qr.permissionDenied'
  | 'qr.permissionRequest'
  | 'qr.photoFailed'
  | 'qr.photoOpening'
  | 'qr.photoScan'
  | 'qr.photoScanning'
  | 'qr.retry'
  | 'qr.scannedOpening'
  | 'qr.scannerTitle'
  | 'qr.startingCamera'
  | 'qr.scanRegisteredDevice'
  | 'qr.zoom'
  | 'gesture.pullToRefresh'
  | 'gesture.releaseToRefresh'
  | 'gesture.refreshing'
  | 'regionMismatch.back'
  | 'regionMismatch.description'
  | 'regionMismatch.deviceRegion'
  | 'regionMismatch.otherRegion'
  | 'regionMismatch.title'
  | 'regionMismatch.validatorRegion'
  | 'settings.autoSync'
  | 'settings.autoSyncDescription'
  | 'settings.biometrics'
  | 'settings.biometricsDescription'
  | 'settings.checkConnection'
  | 'settings.connectionBackend'
  | 'settings.connectionOffline'
  | 'settings.connectionOnline'
  | 'settings.connectionStatus'
  | 'settings.description'
  | 'settings.dndBypass'
  | 'settings.dndBypassActive'
  | 'settings.dndBypassActiveDescription'
  | 'settings.dndBypassDescription'
  | 'settings.dndBypassRequired'
  | 'settings.dndBypassRequiredDescription'
  | 'settings.testNotification'
  | 'settings.testNotificationBody'
  | 'settings.testNotificationDenied'
  | 'settings.darkDescription'
  | 'settings.lightDescription'
  | 'settings.manualOrSystem'
  | 'settings.network'
  | 'settings.notifications'
  | 'settings.notificationsDescription'
  | 'settings.openDndAccess'
  | 'settings.preferences'
  | 'settings.priorityAlert'
  | 'settings.systemDescription'
  | 'settings.theme'
  | 'settings.themeMode'
  | 'settings.title'
  | 'regional.empty'
  | 'regional.legend'
  | 'regional.legendHide'
  | 'regional.legendShow'
  | 'regional.loading'
  | 'regional.monthly'
  | 'regional.subtitle'
  | 'regional.title'
  | 'regional.yearly'
  | 'status.critical'
  | 'status.optimal'
  | 'status.warning'
  | 'session.expired'
  | 'session.expiredIdle'
  | 'session.expiredToast'
  | 'session.logoutSuccess'
  | 'session.logoutSuccessDescription'
  | 'session.restoreFailed'
  | 'session.roleOnly'
  | 'toast.exitApp'
  | 'toast.exitAppDescription'
  | 'toast.loginSuccess'
  | 'toast.loginSuccessDescription'
  | 'validation.priority'
  | 'validation.qrOnly'
  | 'validation.recent'
  | 'validation.openMaps'
  | 'validation.emptyQueue'
  | 'validation.emptyRecent'
  | 'validation.searchPlaceholder'
  | 'validation.attenuationOptional'
  | 'validation.back'
  | 'validation.condition'
  | 'validation.conditionBox'
  | 'validation.conditionCable'
  | 'validation.conditionChecklist'
  | 'validation.conditionCleanliness'
  | 'validation.conditionLabel'
  | 'validation.conditionNotePlaceholder'
  | 'validation.customerAlreadyUsed'
  | 'validation.customerAlreadyUsedDescription'
  | 'validation.conditionPigtail'
  | 'validation.coordinates'
  | 'validation.coordinatesDescription'
  | 'validation.currentLocation'
  | 'validation.customerRelated'
  | 'validation.deviceStatus'
  | 'validation.draftRestored'
  | 'validation.evidenceFailed'
  | 'validation.findings'
  | 'validation.findingsPlaceholder'
  | 'validation.formTitle'
  | 'validation.idRequired'
  | 'validation.identity'
  | 'validation.identityTitle'
  | 'validation.initialInspection'
  | 'validation.initialPhotos'
  | 'validation.installationRequired'
  | 'validation.installationType'
  | 'validation.issue'
  | 'validation.issueRemaining'
  | 'validation.loading'
  | 'validation.loadingDescription'
  | 'validation.latitudeInvalid'
  | 'validation.locationUnavailable'
  | 'validation.locationUnavailableTitle'
  | 'validation.longitudeInvalid'
  | 'validation.newOdpName'
  | 'validation.newOdpPlaceholder'
  | 'validation.newOdpRequired'
  | 'validation.noDevice'
  | 'validation.notFound'
  | 'validation.notFoundDescription'
  | 'validation.noPhoto'
  | 'validation.ontRelated'
  | 'validation.oldOdpName'
  | 'validation.odpTypeRequired'
  | 'validation.photoInside'
  | 'validation.photoOverallFar'
  | 'validation.photoOverallNear'
  | 'validation.photoRequired'
  | 'validation.photoSideViews'
  | 'validation.ports'
  | 'validation.portNotesPlaceholder'
  | 'validation.portRequired'
  | 'validation.portReview'
  | 'validation.popContext'
  | 'validation.portBrokenNoCustomer'
  | 'validation.portUsedRequired'
  | 'validation.preparingPayload'
  | 'validation.history'
  | 'validation.previous'
  | 'validation.processing'
  | 'validation.readyApproval'
  | 'validation.requestSending'
  | 'validation.review'
  | 'validation.reviewSubmit'
  | 'validation.selectInstallation'
  | 'validation.selectMaster'
  | 'validation.selectOdpType'
  | 'validation.selectStatus'
  | 'validation.splitterRatio'
  | 'validation.splitterRequired'
  | 'validation.submit'
  | 'validation.submitDescription'
  | 'validation.submitFailed'
  | 'validation.submitFailedTitle'
  | 'validation.submitRequest'
  | 'validation.submitSuccess'
  | 'validation.submitSuccessDescription'
  | 'validation.submitting'
  | 'validation.clearDraft'
  | 'validation.detailOpen'
  | 'validation.understand'
  | 'validation.next'
  | 'validation.targetOdp'
  | 'validation.technicalNoteRequired'
  | 'validation.totalPortActual'
  | 'validation.totalPortRequired'
  | 'validation.uploadCondition'
  | 'validation.uploadInitial'
  | 'validation.validationIncomplete'
  | 'validation.valueNumeric';

const dictionary: Record<AppLocale, Record<LocaleKey, string>> = {
  en: {
    'about.access': 'Access',
    'about.appDescription': 'Mobile validator app for asset synchronization, fiber optic device validation (ODP, ODC, OTB, OLT, ONT, Joint Closure, Cable), and Syntrix field inspection.',
    'about.appVersion': 'App Version',
    'about.close': 'Close',
    'about.info': 'Information',
    'about.model': 'Model',
    'about.osVersion': 'OS Version',
    'about.platform': 'Platform',
    'about.securityPatch': 'Security Patch',
    'about.subtitle': 'App version and device information.',
    'about.title': 'About',
    'activity.loadingComponents': 'Loading screen',
    'activity.loadingSession': 'Loading validator session',
    'activity.preparingAccess': 'Preparing access and workspace data.',
    'activity.preparingComponents': 'Preparing app components.',
    'app.asset': 'Asset',
    'app.dashboard': 'Dashboard',
    'app.device': 'Device',
    'app.live': 'Live',
    'app.now': 'Now',
    'app.pop': 'POP',
    'app.regionValidator': 'Validator region',
    'app.scan': 'Scan',
    'app.search': 'Search',
    'app.skipToContent': 'Skip to content',
    'app.settings': 'Settings',
    'app.synced': 'Synced',
    'app.validator': 'Validator',
    'asset.backOpen': 'Open',
    'asset.deviceList': 'Device List',
    'asset.emptyDeviceFilter': 'No device matches the filter',
    'asset.emptyDevicePop': 'No device in this POP yet',
    'asset.emptyDevicePopDescription': 'Devices appear here after they are linked to this POP.',
    'asset.emptyPop': 'POP not found',
    'asset.loading': 'Loading assets',
    'asset.loadingDescription': 'Fetching POP and device lists for validator scope.',
    'asset.overview': 'Asset Overview',
    'asset.popDetail': 'POP Detail',
    'asset.popNotSelected': 'POP not selected',
    'asset.popSelected': 'Selected POP',
    'asset.searchDevice': 'Search {type}...',
    'asset.searchDeviceType': 'Search device type...',
    'asset.searchPop': 'Search POP name or location...',
    'asset.statusAll': 'All',
    'asset.statusPending': 'Pending',
    'asset.statusQueue': 'Queue',
    'asset.statusRejected': 'Reject',
    'asset.statusUnvalidated': 'New',
    'asset.statusValid': 'Valid',
    'asset.type': 'Type',
    'asset.typeCount': '{count} types',
    'asset.unit': 'unit',
    'asset.unitCount': '{count} units',
    'asset.updated': 'Updated',
    'camera.capture': 'Capture evidence photo',
    'camera.directUnavailable': 'Direct camera is not available on this device. Use Phone Camera to capture evidence.',
    'camera.evidence': 'Evidence Camera',
    'camera.fallback': 'Phone Camera',
    'camera.fallbackError': 'Native camera failed to capture photo.',
    'camera.gps': 'GPS',
    'camera.locationUnavailable': 'Location is not available. Tap GPS or make sure location permission is enabled.',
    'camera.processFailed': 'Evidence photo failed to process.',
    'camera.torch': 'Torch',
    'camera.watermark': 'Watermark will be embedded in the photo',
    'dashboard.actionNeeded': 'Action Needed',
    'dashboard.assetOverview': 'Asset Overview',
    'dashboard.lastSync': 'Last sync',
    'dashboard.lastSubmit': 'Last submit',
    'dashboard.loadingBackend': 'Syncing backend data',
    'dashboard.mySubmissions': 'My Submissions',
    'dashboard.needsValidation': 'Needs Validation',
    'dashboard.scopeSummary': 'Scope Summary',
    'dashboard.totalDevice': 'Total Device',
    'dashboard.totalPop': 'Total POP',
    'dashboard.validated': 'Validated',
    'detail.address': 'Address',
    'detail.assetUpdated': 'Asset Updated',
    'detail.assetGroup': 'Asset Group',
    'detail.brand': 'Brand',
    'detail.capacity': 'Capacity',
    'detail.closeGallery': 'Close gallery',
    'detail.closePreview': 'Close preview',
    'detail.deviceGallery': 'Device Gallery',
    'detail.deviceId': 'Device ID',
    'detail.deviceName': 'Device Name',
    'detail.gallery': 'Gallery preview',
    'detail.galleryActions': 'Image options',
    'detail.galleryActionsDescription': 'Save evidence image to the device Downloads folder.',
    'detail.galleryAvailable': '{count} image available',
    'detail.galleryPartialLoadWarning': 'Some evidence previews could not be loaded. Check your connection and reopen this detail if needed.',
    'detail.history': 'Validation History',
    'detail.imageAttachments': 'Image Attachments',
    'detail.installationDate': 'Installation Date',
    'detail.inventoryId': 'Inventory ID',
    'detail.lastValidation': 'Last Validation',
    'detail.location': 'Location',
    'detail.manufacturer': 'Manufacturer',
    'detail.miniGallery': 'Mini Gallery',
    'detail.model': 'Model',
    'detail.newOdpName': 'New Device Name',
    'detail.noGallery': 'No image attachment yet',
    'detail.noHistory': 'No field validation history yet',
    'detail.noPort': 'Device port is not available yet.',
    'detail.portActive': 'Active Port',
    'detail.portBroken': 'Broken',
    'detail.portIdle': 'Idle',
    'detail.portReserved': 'Reserved',
    'detail.portTotal': 'Total',
    'detail.portUsed': 'Used',
    'detail.capacityNetwork': 'Capacity & Network',
    'detail.odpDistribution': 'ODP DISTRIBUTION',
    'detail.portUtilization': 'Port Utilization',
    'detail.relationVendor': 'Relation & Vendor',
    'detail.topologySummary': 'Topology Summary',
    'detail.topologySummaryDescription': 'Read-only summary of the approved inventory topology.',
    'detail.qrIdentity': 'QR Identity',
    'detail.qrIdentityDescription': 'Asset identity from the QR label and approved inventory data.',
    'detail.deviceType': 'Device Type',
    'detail.portOdp': 'Device Ports',
    'detail.partialLoadWarning': 'Some topology, history, or gallery data could not be loaded. The visible data remains read-only from the latest successful server response.',
    'detail.readOnly': 'Read-only detail',
    'detail.readOnlyDescription': 'Data is synchronized with Syntrix web asset detail. Field validation can only start through QR scan from the bottom navigation scan button.',
    'detail.requestStatus': 'Validation Request Status',
    'detail.saveFailed': 'Save Failed',
    'detail.saveFailedDescription': 'Evidence image could not be saved.',
    'detail.saveSuccess': 'Image Saved',
    'detail.saveSuccessDescription': 'Saved to Pictures/Syntrix-One.',
    'detail.savedToDownloads': 'Image prepared for Downloads.',
    'detail.splitterCapacity': 'Splitter Capacity',
    'detail.validationDate': 'Validation Date',
    'detail.validator': 'Validator',
    'detail.validatedOdp': 'Device already validated',
    'language.description': 'Choose the interface language used across Syntrix-One.',
    'language.english': 'English',
    'language.indonesian': 'Indonesia',
    'language.title': 'Language',
    'login.accessValidator': 'Validator access only',
    'login.email': 'Email',
    'login.emailNotVerified': 'Email not verified',
    'login.emailUnverifiedDescription': 'Your email is not verified yet. Open the verification email from Syntrix, complete verification, then sign in again.',
    'login.failed': 'Login failed',
    'login.failedDescription': 'Login failed. Check your connection and try again.',
    'login.hidePassword': 'Hide password',
    'login.invalidCredentials': 'Incorrect email or password.',
    'login.invalidRole': 'This mobile app is only available for validator accounts.',
    'login.login': 'Sign In',
    'login.password': 'Password',
    'login.resetPassword': 'Reset Password',
    'login.sessionMissing': 'Login failed. Session was not received from backend.',
    'login.showPassword': 'Show password',
    'login.verifying': 'Verifying Login',
    'nav.about': 'About',
    'nav.logout': 'Logout',
    'nav.notifications': 'Notifications',
    'nav.profile': 'Profile',
    'nav.settings': 'Settings',
    'notification.dataReady': 'Backend data is ready.',
    'notification.priority': 'Validation Priority',
    'notification.priorityDescription': '{count} devices need follow-up in {region}.',
    'notification.popCoverage': '{count} POP is available in validator scope.',
    'notification.sync': 'Synchronization',
    'onboarding.camera': 'Camera',
    'onboarding.cameraDescription': 'QR and evidence',
    'onboarding.continue': 'Continue to Login',
    'onboarding.draft': 'Local Draft',
    'onboarding.draftDescription': 'Form data stays on the device until field validation is submitted.',
    'onboarding.evidence': 'Evidence Photo',
    'onboarding.evidenceDescription': 'Rear camera is used for evidence with timestamp and coordinate watermark.',
    'onboarding.fieldValidator': 'Field Validator',
    'onboarding.location': 'Location',
    'onboarding.locationDescription': 'Photo coordinates',
    'onboarding.notification': 'Notification',
    'onboarding.notificationDescription': 'Validation task and request status alerts',
    'onboarding.priorityAlert': 'Priority Alert',
    'onboarding.priorityAlertDescription': 'Keep critical alerts visible during Do Not Disturb.',
    'onboarding.dndAccessRequired': 'Enable Do Not Disturb access for Syntrix-One, then return to this app and tap Enable Permissions again.',
    'onboarding.permissionActive': 'Camera, location, and notifications are ready.',
    'onboarding.permissionIncomplete': 'Camera, location, or notification permission is incomplete. Enable it from device Settings before validation.',
    'onboarding.permissions': 'Permissions',
    'onboarding.process': 'Processing...',
    'onboarding.qr': 'Scan Device QR',
    'onboarding.qrDescription': 'Validation forms only open from device QR to keep region scope controlled.',
    'onboarding.ready': 'Ready',
    'onboarding.requestPermission': 'Enable Permissions',
    'onboarding.permissionProcessFailed': 'Permission could not be processed.',
    'onboarding.permissionActiveStatus': 'Active',
    'onboarding.permissionPendingStatus': 'Pending',
    'onboarding.setup': 'Setup',
    'onboarding.sop': 'VALIDATOR SOP',
    'onboarding.subtitle': 'QR-first workflow for Syntrix-One field asset validation.',
    'profile.account': 'Account',
    'profile.accountInfo': 'Account Information',
    'profile.assignedRegion': 'Assigned Region',
    'profile.avatar': 'Avatar',
    'profile.deleteAvatar': 'Delete',
    'profile.edit': 'Edit Profile',
    'profile.email': 'Email',
    'profile.fullName': 'Full Name',
    'profile.identity': 'Identity, avatar, and account information.',
    'profile.logout': 'Logout',
    'profile.role': 'Role',
    'profile.security': 'Security',
    'profile.title': 'Profile',
    'profile.updated': 'Profile updated successfully.',
    'profile.validationDone': 'Validation Done',
    'profile.accountDescription': 'Core account data. Sensitive data changes are handled by the system admin.',
    'profile.avatarRemoved': 'Avatar removed successfully',
    'profile.avatarRemovedDescription': 'Profile photo now uses account initials.',
    'profile.avatarTooLarge': 'Avatar size must be 5MB or smaller.',
    'profile.avatarType': 'Avatar file must be an image.',
    'profile.incomplete': 'Profile data incomplete',
    'profile.nameRequired': 'Full Name is required.',
    'profile.save': 'Save Changes',
    'profile.saveDescription': 'Name and avatar changes have been saved.',
    'profile.saveFailed': 'Failed to save profile',
    'profile.saving': 'Saving Profile',
    'profile.securityDescription': 'Use Syntrix web to change password or send a reset password link.',
    'profile.selectedFile': 'Selected file: {name}. Tap Save Changes to apply.',
    'qr.mismatch': 'QR Not Matched',
    'qr.mismatchDescription': 'Scan a registered Syntrix backend device QR.',
    'qr.notAccessibleDescription': 'This QR is registered, but your account cannot access the device detail. It may belong to another region or has been disabled.',
    'qr.notFoundDescription': 'This QR is not registered anymore. The device may have been deleted, moved, or the label is no longer valid.',
    'qr.otherRegionDescription': 'This QR belongs to {deviceRegion}. Your validator scope is {validatorRegion}. Validation can only continue for devices inside your region.',
    'qr.result': 'QR Scan Result',
    'qr.cameraActive': 'Camera active. Point the QR into the frame.',
    'qr.cameraMissing': 'Camera not found.',
    'qr.cameraMissingDescription': 'The device did not provide a usable camera list.',
    'qr.cameraNotReady': 'Scanner is not ready.',
    'qr.cameraOpenFailed': 'Camera failed to open. Check app camera permission.',
    'qr.cameraPermissionMissing': 'Camera permission is not enabled.',
    'qr.closeScanner': 'Close QR scanner',
    'qr.errorTitle': 'Camera cannot be opened',
    'qr.instruction': 'Point the device QRCode into the frame for automatic detection.',
    'qr.loadingData': 'Loading scanned device data',
    'qr.loadingDataDescription': 'Checking QR data, device region, and validator access before opening the validation form.',
    'qr.openingCamera': 'Opening camera...',
    'qr.permissionDenied': 'Enable camera permission so the QR scanner can read device labels.',
    'qr.permissionRequest': 'Requesting camera access...',
    'qr.photoFailed': 'QR was not detected in the photo. Retake with sharper focus and closer distance.',
    'qr.photoOpening': 'Opening still camera...',
    'qr.photoScan': 'Take QR Photo',
    'qr.photoScanning': 'Scanning photo...',
    'qr.retry': 'Try Again',
    'qr.scannedOpening': 'QR detected. Opening validation form...',
    'qr.scannerTitle': 'Scan device QR',
    'qr.startingCamera': 'Preparing camera...',
    'qr.scanRegisteredDevice': 'Scan a registered device QR containing ID, inventory, name, or serial.',
    'qr.zoom': 'Zoom for small QR',
    'gesture.pullToRefresh': 'Pull to refresh',
    'gesture.releaseToRefresh': 'Release to refresh',
    'gesture.refreshing': 'Refreshing',
    'regionMismatch.back': 'Back to Dashboard',
    'regionMismatch.description': 'This QR belongs to another region. Validation can only continue within your validator scope.',
    'regionMismatch.deviceRegion': 'Device Region',
    'regionMismatch.otherRegion': 'Another region',
    'regionMismatch.title': 'QR outside validator scope',
    'regionMismatch.validatorRegion': 'Validator Region',
    'settings.autoSync': 'Auto Sync',
    'settings.autoSyncDescription': 'Field data synchronization',
    'settings.biometrics': 'Biometric Access',
    'settings.biometricsDescription': 'Face ID and fingerprint',
    'settings.checkConnection': 'Check Connection',
    'settings.connectionBackend': 'Syntrix backend connection',
    'settings.connectionOffline': 'Connection offline',
    'settings.connectionOnline': 'Connection online',
    'settings.connectionStatus': 'Network status: {status} ({type}).',
    'settings.description': 'Manage application access and backend connection.',
    'settings.dndBypass': 'Do Not Disturb Access',
    'settings.dndBypassActive': 'Priority alert is active',
    'settings.dndBypassActiveDescription': 'Syntrix Alerts can bypass Do Not Disturb for critical validation updates.',
    'settings.dndBypassDescription': 'Allow Syntrix-One to keep critical validation notifications visible during Do Not Disturb.',
    'settings.dndBypassRequired': 'Special access required',
    'settings.dndBypassRequiredDescription': 'Enable Do Not Disturb access for Syntrix-One, then return to Settings.',
    'settings.testNotification': 'Send test notification',
    'settings.testNotificationBody': 'Local notification pipeline is working on this device.',
    'settings.testNotificationDenied': 'Notification permission is off. Enable notifications for Syntrix-One in system Settings, then try again.',
    'settings.darkDescription': 'Dark appearance',
    'settings.lightDescription': 'Light appearance',
    'settings.manualOrSystem': 'Choose a manual appearance or follow the system setting.',
    'settings.network': 'Network Configuration',
    'settings.notifications': 'Notifications',
    'settings.notificationsDescription': 'Request and validation updates',
    'settings.openDndAccess': 'Open DND Access',
    'settings.preferences': 'Preferences',
    'settings.priorityAlert': 'Priority Alert',
    'settings.systemDescription': 'Follow Android theme',
    'settings.theme': 'Appearance',
    'settings.themeMode': 'App Theme',
    'settings.title': 'Settings',
    'regional.empty': 'Regional progress data is not available yet.',
    'regional.legend': 'Legend',
    'regional.legendHide': 'Hide legend',
    'regional.legendShow': 'Show region legend ({count})',
    'regional.loading': 'Loading progress chart',
    'regional.monthly': 'Monthly',
    'regional.subtitle': 'Regional Progress',
    'regional.title': 'All Region Validation',
    'regional.yearly': 'Yearly',
    'status.critical': 'Critical',
    'status.optimal': 'Good',
    'status.warning': 'Check',
    'session.expired': 'Session expired. Please sign in again.',
    'session.expiredIdle': 'You were logged out automatically after 7 days of inactivity.',
    'session.expiredToast': 'Automatic logout after more than 7 days idle.',
    'session.logoutSuccess': 'Logout Successful',
    'session.logoutSuccessDescription': 'Validator session has been closed.',
    'session.restoreFailed': 'Session could not be restored. Please sign in again.',
    'session.roleOnly': 'This mobile app is only for validator role.',
    'toast.exitApp': 'Exit App',
    'toast.exitAppDescription': 'Press once more to exit.',
    'toast.loginSuccess': 'Login Successful',
    'toast.loginSuccessDescription': 'Validator data synchronization has started.',
    'validation.attenuationOptional': 'Attenuation dBm (optional)',
    'validation.back': 'Back',
    'validation.condition': 'Condition',
    'validation.conditionBox': 'Device Box',
    'validation.conditionCable': 'Cable Neatness',
    'validation.conditionChecklist': 'Condition Checklist',
    'validation.conditionCleanliness': 'Device Cleanliness',
    'validation.conditionLabel': 'Device Label',
    'validation.conditionNotePlaceholder': 'Technical note if there is an issue...',
    'validation.conditionPigtail': 'Pigtail and Adapter',
    'validation.coordinates': 'Field Coordinates',
    'validation.coordinatesDescription': 'Use current GPS location or enter decimal degrees manually.',
    'validation.currentLocation': 'Current Location',
    'validation.customerRelated': 'Related customer',
    'validation.customerAlreadyUsed': 'Customer already used',
    'validation.customerAlreadyUsedDescription': 'This customer is already assigned to another port on this ODP. Release it there first.',
    'validation.deviceStatus': 'Device Status',
    'validation.draftRestored': 'Local draft restored. Text inputs, selections, and ports are saved automatically; photos must be selected again if the app is fully closed.',
    'validation.evidenceFailed': 'Evidence photo failed',
    'validation.findings': 'Finding Notes',
    'validation.findingsPlaceholder': 'Summary of field validation result...',
    'validation.formTitle': 'Device Validation Form',
    'validation.idRequired': 'Device must be selected from QR scan.',
    'validation.identity': 'Identity',
    'validation.identityTitle': 'Device Identity',
    'validation.initialInspection': 'Initial Inspection',
    'validation.initialPhotos': 'Initial Photos',
    'validation.installationRequired': 'Installation type is required.',
    'validation.installationType': 'Installation Type',
    'validation.issue': 'Issue',
    'validation.issueRemaining': '{count} issue remains',
    'validation.loading': 'Loading validation data',
    'validation.loadingDescription': 'Fetching device, customer, ONT, and POP-related port master data.',
    'validation.latitudeInvalid': 'Latitude must be a decimal degree between -90 and 90.',
    'validation.locationUnavailable': 'Current location is not available. Make sure location permission and GPS are enabled, or fill coordinates manually.',
    'validation.locationUnavailableTitle': 'Location unavailable',
    'validation.longitudeInvalid': 'Longitude must be a decimal degree between -180 and 180.',
    'validation.newOdpName': 'New Device Name',
    'validation.newOdpPlaceholder': 'Fill only if the device name changes',
    'validation.newOdpRequired': 'New device name is required.',
    'validation.noDevice': 'QR is not linked to device data',
    'validation.notFound': 'Device not found',
    'validation.notFoundDescription': 'QR result does not match backend device data. Scan a registered device QR containing ID, inventory, name, or serial.',
    'validation.noPhoto': 'No photo yet',
    'validation.ontRelated': 'Related ONT',
    'validation.oldOdpName': 'Current Device Name',
    'validation.odpTypeRequired': 'Device type is required.',
    'validation.photoInside': 'Inside device close-up photo',
    'validation.photoOverallFar': 'Full device photo from distance',
    'validation.photoOverallNear': 'Full device close-range photo',
    'validation.photoRequired': '{label} is required.',
    'validation.photoSideViews': 'Right and left side photos',
    'validation.ports': 'Port',
    'validation.portNotesPlaceholder': 'Port notes...',
    'validation.portRequired': 'Port {port} attenuation is required.',
    'validation.portReview': 'Port & Attenuation',
    'validation.popContext': 'POP',
    'validation.portBrokenNoCustomer': 'Port marked as broken. Customer and ONT cannot be assigned.',
    'validation.portUsedRequired': 'Used port {port} must have Customer or ONT.',
    'validation.preparingPayload': 'Preparing validation payload...',
    'validation.history': 'Validation History',
    'validation.previous': 'Prev',
    'validation.processing': 'Processing validation data...',
    'validation.priority': 'Validation Priority',
    'validation.qrOnly': 'Validation only starts from QR scan.',
    'validation.readyApproval': 'Ready to submit for admin region approval',
    'validation.requestSending': 'Sending approval request...',
    'validation.recent': 'Recent',
    'validation.openMaps': 'Maps',
    'validation.emptyQueue': 'No validation queue',
    'validation.emptyRecent': 'No recent validation yet',
    'validation.searchPlaceholder': 'Search name, serial, inventory...',
    'validation.review': 'Review',
    'validation.reviewSubmit': 'Submit Review',
    'validation.selectInstallation': 'Select installation type',
    'validation.selectMaster': 'Select Master Data',
    'validation.selectOdpType': 'Select device type',
    'validation.selectStatus': 'Select status',
    'validation.splitterRatio': 'Splitter Ratio',
    'validation.splitterRequired': 'Splitter ratio is required.',
    'validation.submit': 'Submit',
    'validation.submitDescription': 'Approval request has been created. Field data is waiting for admin region review.',
    'validation.submitFailed': 'Validation submit failed.',
    'validation.submitFailedTitle': 'Submit validation failed',
    'validation.submitSuccess': 'Validation submitted successfully',
    'validation.submitSuccessDescription': 'Approval request has been created. Field data is waiting for admin region review.',
    'validation.submitRequest': 'Submit validation',
    'validation.submitting': 'Submitting…',
    'validation.clearDraft': 'Clearing local draft...',
    'validation.detailOpen': 'View Device Detail',
    'validation.understand': 'Understood',
    'validation.next': 'Next',
    'validation.targetOdp': 'Target Device',
    'validation.technicalNoteRequired': '{label} note is required when condition has an issue.',
    'validation.totalPortActual': 'Actual Total Port',
    'validation.totalPortRequired': 'Device capacity is required.',
    'validation.uploadCondition': 'Uploading condition evidence...',
    'validation.uploadInitial': 'Uploading initial photos...',
    'validation.validationIncomplete': 'Validation is incomplete',
    'validation.valueNumeric': 'Port {port} attenuation must be numeric.',
  },
  id: {
    'about.access': 'Akses',
    'about.appDescription': 'Aplikasi mobile validator untuk sinkronisasi aset, validasi perangkat fiber optik (ODP, ODC, OTB, OLT, ONT, Joint Closure, Kabel), dan inspeksi lapangan Syntrix.',
    'about.appVersion': 'App Version',
    'about.close': 'Tutup',
    'about.info': 'Informasi',
    'about.model': 'Model',
    'about.osVersion': 'OS Version',
    'about.platform': 'Platform',
    'about.securityPatch': 'Security Patch',
    'about.subtitle': 'Versi aplikasi dan informasi perangkat.',
    'about.title': 'About',
    'activity.loadingComponents': 'Memuat halaman',
    'activity.loadingSession': 'Memuat sesi validator',
    'activity.preparingAccess': 'Menyiapkan akses dan data kerja.',
    'activity.preparingComponents': 'Menyiapkan komponen aplikasi.',
    'app.asset': 'Asset',
    'app.dashboard': 'Dashboard',
    'app.device': 'Device',
    'app.live': 'Live',
    'app.now': 'Now',
    'app.pop': 'POP',
    'app.regionValidator': 'Region validator',
    'app.scan': 'Scan',
    'app.search': 'Cari',
    'app.skipToContent': 'Lewati ke konten',
    'app.settings': 'Settings',
    'app.synced': 'Tersinkron',
    'app.validator': 'Validator',
    'asset.backOpen': 'Buka',
    'asset.deviceList': 'Daftar Device',
    'asset.emptyDeviceFilter': 'Tidak ada device sesuai filter',
    'asset.emptyDevicePop': 'Belum ada device di POP ini',
    'asset.emptyDevicePopDescription': 'Device akan muncul jika sudah memiliki relasi POP terkait.',
    'asset.emptyPop': 'POP tidak ditemukan',
    'asset.loading': 'Memuat asset',
    'asset.loadingDescription': 'Mengambil daftar POP dan device sesuai scope validator.',
    'asset.overview': 'Asset Overview',
    'asset.popDetail': 'POP Detail',
    'asset.popNotSelected': 'POP belum dipilih',
    'asset.popSelected': 'POP Terpilih',
    'asset.searchDevice': 'Cari {type}...',
    'asset.searchDeviceType': 'Cari tipe device...',
    'asset.searchPop': 'Cari nama POP atau lokasi...',
    'asset.statusAll': 'Semua',
    'asset.statusPending': 'Pending',
    'asset.statusQueue': 'Queue',
    'asset.statusRejected': 'Reject',
    'asset.statusUnvalidated': 'Belum',
    'asset.statusValid': 'Valid',
    'asset.type': 'Tipe',
    'asset.typeCount': '{count} tipe',
    'asset.unit': 'unit',
    'asset.unitCount': '{count} unit',
    'asset.updated': 'Update',
    'camera.capture': 'Ambil foto evidence',
    'camera.directUnavailable': 'Kamera langsung tidak tersedia di perangkat ini. Gunakan Kamera HP untuk tetap mengambil foto evidence.',
    'camera.evidence': 'Evidence Camera',
    'camera.fallback': 'Kamera HP',
    'camera.fallbackError': 'Kamera native gagal mengambil foto.',
    'camera.gps': 'GPS',
    'camera.locationUnavailable': 'Lokasi belum tersedia. Tekan GPS atau pastikan permission lokasi aktif.',
    'camera.processFailed': 'Foto evidence gagal diproses.',
    'camera.torch': 'Senter',
    'camera.watermark': 'Watermark akan tertanam di foto',
    'dashboard.actionNeeded': 'Perlu Tindak Lanjut',
    'dashboard.assetOverview': 'Asset Overview',
    'dashboard.lastSync': 'Last sync',
    'dashboard.lastSubmit': 'Submit terakhir',
    'dashboard.loadingBackend': 'Sinkronisasi data backend',
    'dashboard.mySubmissions': 'Submit Saya',
    'dashboard.needsValidation': 'Perlu Validasi',
    'dashboard.scopeSummary': 'Ringkasan Scope',
    'dashboard.totalDevice': 'Total Device',
    'dashboard.totalPop': 'Total POP',
    'dashboard.validated': 'Tervalidasi',
    'detail.address': 'Address',
    'detail.assetUpdated': 'Update Asset',
    'detail.assetGroup': 'Asset Group',
    'detail.brand': 'Brand',
    'detail.capacity': 'Kapasitas',
    'detail.closeGallery': 'Tutup gallery',
    'detail.closePreview': 'Tutup preview',
    'detail.deviceGallery': 'Device Gallery',
    'detail.deviceId': 'Device ID',
    'detail.deviceName': 'Device Name',
    'detail.gallery': 'Gallery preview',
    'detail.galleryActions': 'Pilihan gambar',
    'detail.galleryActionsDescription': 'Simpan gambar evidence ke folder Downloads perangkat.',
    'detail.galleryAvailable': '{count} gambar tersedia',
    'detail.galleryPartialLoadWarning': 'Sebagian preview evidence belum bisa dimuat. Periksa koneksi lalu buka ulang detail ini jika diperlukan.',
    'detail.history': 'Histori Validasi',
    'detail.imageAttachments': 'Image Attachments',
    'detail.installationDate': 'Tanggal Instalasi',
    'detail.inventoryId': 'ID Inventory',
    'detail.lastValidation': 'Validasi Terakhir',
    'detail.location': 'Lokasi',
    'detail.manufacturer': 'Manufacturer',
    'detail.miniGallery': 'Mini Gallery',
    'detail.model': 'Model',
    'detail.newOdpName': 'Nama Perangkat Baru',
    'detail.noGallery': 'Belum ada foto lampiran',
    'detail.noHistory': 'Belum ada histori validasi lapangan',
    'detail.noPort': 'Port perangkat belum tersedia.',
    'detail.portActive': 'Port Aktif',
    'detail.portBroken': 'Rusak',
    'detail.portIdle': 'Idle',
    'detail.portReserved': 'Reserved',
    'detail.portTotal': 'Total',
    'detail.portUsed': 'Terpakai',
    'detail.capacityNetwork': 'Kapasitas & Jaringan',
    'detail.odpDistribution': 'ODP DISTRIBUSI',
    'detail.portUtilization': 'Pemanfaatan Port',
    'detail.relationVendor': 'Relasi & Vendor',
    'detail.topologySummary': 'Ringkasan Topologi',
    'detail.topologySummaryDescription': 'Ringkasan read-only dari topology inventory approved.',
    'detail.qrIdentity': 'Identitas QR',
    'detail.qrIdentityDescription': 'Identitas asset dari label QR dan data inventory approved.',
    'detail.deviceType': 'Tipe Device',
    'detail.portOdp': 'Port Perangkat',
    'detail.partialLoadWarning': 'Sebagian data topologi, histori, atau galeri belum bisa dimuat. Data yang tampil tetap read-only dari server terakhir yang berhasil.',
    'detail.readOnly': 'Detail read-only',
    'detail.readOnlyDescription': 'Data diselaraskan dengan detail aset di Syntrix web. Validasi lapangan hanya dapat dimulai melalui scan QR dari tombol scan navigasi bawah.',
    'detail.requestStatus': 'Status Pengajuan Validasi',
    'detail.saveFailed': 'Gagal Menyimpan',
    'detail.saveFailedDescription': 'Gambar foto tidak dapat disimpan.',
    'detail.saveSuccess': 'Gambar Tersimpan',
    'detail.saveSuccessDescription': 'Tersimpan di Pictures/Syntrix-One.',
    'detail.savedToDownloads': 'Gambar disiapkan untuk Downloads.',
    'detail.splitterCapacity': 'Kapasitas Splitter',
    'detail.validationDate': 'Tanggal Validasi',
    'detail.validator': 'Validator',
    'detail.validatedOdp': 'Perangkat sudah terverifikasi',
    'language.description': 'Pilih bahasa antarmuka yang digunakan di Syntrix-One.',
    'language.english': 'English',
    'language.indonesian': 'Indonesia',
    'language.title': 'Bahasa',
    'login.accessValidator': 'Akses khusus validator',
    'login.email': 'Email',
    'login.emailNotVerified': 'Email belum diverifikasi',
    'login.emailUnverifiedDescription': 'Email akun belum diverifikasi. Buka email verifikasi dari Syntrix, selesaikan verifikasi, lalu login kembali.',
    'login.failed': 'Login gagal',
    'login.failedDescription': 'Login gagal. Periksa koneksi lalu coba lagi.',
    'login.hidePassword': 'Sembunyikan password',
    'login.invalidCredentials': 'Email atau password salah.',
    'login.invalidRole': 'Aplikasi mobile hanya dapat digunakan oleh akun validator.',
    'login.login': 'Masuk',
    'login.password': 'Password',
    'login.resetPassword': 'Reset Password',
    'login.sessionMissing': 'Login gagal. Session tidak diterima dari backend.',
    'login.showPassword': 'Tampilkan password',
    'login.verifying': 'Memverifikasi Login',
    'nav.about': 'About',
    'nav.logout': 'Logout',
    'nav.notifications': 'Notifikasi',
    'nav.profile': 'Profile',
    'nav.settings': 'Pengaturan',
    'notification.dataReady': 'Data backend siap digunakan.',
    'notification.priority': 'Prioritas Validasi',
    'notification.priorityDescription': '{count} perangkat perlu tindak lanjut di {region}.',
    'notification.popCoverage': '{count} POP tersedia untuk scope validator.',
    'notification.sync': 'Sinkronisasi',
    'onboarding.camera': 'Kamera',
    'onboarding.cameraDescription': 'QR dan evidence',
    'onboarding.continue': 'Lanjut ke Login',
    'onboarding.draft': 'Draft Lokal',
    'onboarding.draftDescription': 'Data form tetap tersimpan di perangkat selama validasi lapangan belum disubmit.',
    'onboarding.evidence': 'Foto Evidence',
    'onboarding.evidenceDescription': 'Kamera belakang dipakai untuk evidence dengan watermark waktu dan koordinat.',
    'onboarding.fieldValidator': 'Field Validator',
    'onboarding.location': 'Lokasi',
    'onboarding.locationDescription': 'Koordinat foto',
    'onboarding.notification': 'Notifikasi',
    'onboarding.notificationDescription': 'Alert task validasi dan status request',
    'onboarding.priorityAlert': 'Alert Prioritas',
    'onboarding.priorityAlertDescription': 'Menjaga alert penting tetap muncul saat Do Not Disturb aktif.',
    'onboarding.dndAccessRequired': 'Aktifkan akses Do Not Disturb untuk Syntrix-One, lalu kembali ke aplikasi dan tekan Aktifkan Permission lagi.',
    'onboarding.permissionActive': 'Kamera, lokasi, dan notifikasi siap digunakan.',
    'onboarding.permissionIncomplete': 'Permission kamera, lokasi, atau notifikasi belum lengkap. Aktifkan dari Settings perangkat sebelum validasi.',
    'onboarding.permissions': 'Permission',
    'onboarding.process': 'Memproses...',
    'onboarding.qr': 'Scan QR Device',
    'onboarding.qrDescription': 'Form validasi hanya dibuka dari QR perangkat agar scope region tetap terkendali.',
    'onboarding.ready': 'Siap',
    'onboarding.requestPermission': 'Aktifkan Permission',
    'onboarding.permissionProcessFailed': 'Permission belum bisa diproses.',
    'onboarding.permissionActiveStatus': 'Aktif',
    'onboarding.permissionPendingStatus': 'Pending',
    'onboarding.setup': 'Setup Awal',
    'onboarding.sop': 'SOP VALIDATOR',
    'onboarding.subtitle': 'Workflow QR-first untuk validasi aset Syntrix-One di lapangan.',
    'profile.account': 'Akun',
    'profile.accountInfo': 'Informasi Akun',
    'profile.assignedRegion': 'Wilayah Tugas',
    'profile.avatar': 'Avatar',
    'profile.deleteAvatar': 'Hapus',
    'profile.edit': 'Edit Profile',
    'profile.email': 'Email',
    'profile.fullName': 'Full Name',
    'profile.identity': 'Identitas, avatar, dan informasi akun.',
    'profile.logout': 'Logout',
    'profile.role': 'Role',
    'profile.security': 'Security',
    'profile.title': 'Profile',
    'profile.updated': 'Profile berhasil diperbarui.',
    'profile.validationDone': 'Validasi Selesai',
    'profile.accountDescription': 'Data akun inti. Perubahan data sensitif dilakukan oleh admin sistem.',
    'profile.avatarRemoved': 'Avatar berhasil dihapus',
    'profile.avatarRemovedDescription': 'Foto profile sekarang menggunakan inisial akun.',
    'profile.avatarTooLarge': 'Ukuran avatar maksimal 5MB.',
    'profile.avatarType': 'File avatar harus berupa gambar.',
    'profile.incomplete': 'Data profile belum lengkap',
    'profile.nameRequired': 'Full Name wajib diisi.',
    'profile.save': 'Simpan Perubahan',
    'profile.saveDescription': 'Perubahan nama dan avatar sudah disimpan.',
    'profile.saveFailed': 'Gagal menyimpan profile',
    'profile.saving': 'Menyimpan Profile',
    'profile.securityDescription': 'Gunakan halaman web Syntrix untuk mengganti password atau mengirim link reset password.',
    'profile.selectedFile': 'File dipilih: {name}. Tekan Simpan Perubahan untuk menerapkan.',
    'qr.mismatch': 'QR Tidak Cocok',
    'qr.mismatchDescription': 'Scan QR device yang terdaftar di backend Syntrix.',
    'qr.notAccessibleDescription': 'QR ini terdaftar, tetapi akun kamu tidak dapat mengakses detail device. Kemungkinan device berada di region lain atau sudah dinonaktifkan.',
    'qr.notFoundDescription': 'QR ini sudah tidak terdaftar. Device kemungkinan sudah dihapus, dipindahkan, atau label QR sudah tidak berlaku.',
    'qr.otherRegionDescription': 'QR ini milik {deviceRegion}. Scope validator kamu adalah {validatorRegion}. Validasi hanya dapat dilanjutkan untuk device di region kamu.',
    'qr.result': 'Hasil Scan QR',
    'qr.cameraActive': 'Kamera aktif. Arahkan QR ke dalam frame.',
    'qr.cameraMissing': 'Kamera tidak ditemukan.',
    'qr.cameraMissingDescription': 'Device tidak memberikan daftar kamera yang dapat digunakan.',
    'qr.cameraNotReady': 'Scanner belum siap.',
    'qr.cameraOpenFailed': 'Kamera gagal dibuka. Periksa permission kamera aplikasi.',
    'qr.cameraPermissionMissing': 'Permission kamera belum aktif.',
    'qr.closeScanner': 'Tutup scanner QR',
    'qr.errorTitle': 'Kamera belum bisa dibuka',
    'qr.instruction': 'Arahkan QRCode Device ke dalam frame untuk deteksi otomatis.',
    'qr.loadingData': 'Memuat data device hasil scan',
    'qr.loadingDataDescription': 'Mengecek data QR, region device, dan akses validator sebelum membuka form validasi.',
    'qr.openingCamera': 'Membuka kamera...',
    'qr.permissionDenied': 'Aktifkan izin kamera agar scanner QR dapat membaca label perangkat.',
    'qr.permissionRequest': 'Meminta akses kamera...',
    'qr.photoFailed': 'QR belum terbaca dari foto. Ulangi dengan fokus lebih tajam dan jarak lebih dekat.',
    'qr.photoOpening': 'Membuka kamera foto...',
    'qr.photoScan': 'Ambil Foto QR',
    'qr.photoScanning': 'Membaca foto...',
    'qr.retry': 'Coba Lagi',
    'qr.scannedOpening': 'QR terbaca. Membuka form validasi...',
    'qr.scannerTitle': 'Pindai QR device',
    'qr.startingCamera': 'Menyiapkan kamera...',
    'qr.scanRegisteredDevice': 'Scan QR perangkat terdaftar yang berisi ID, inventaris, nama, atau serial.',
    'qr.zoom': 'Zoom untuk QR kecil',
    'gesture.pullToRefresh': 'Tarik untuk menyegarkan',
    'gesture.releaseToRefresh': 'Lepas untuk menyegarkan',
    'gesture.refreshing': 'Menyegarkan',
    'regionMismatch.back': 'Kembali ke Dashboard',
    'regionMismatch.description': 'QR ini berasal dari region lain. Validasi hanya dapat dilanjutkan jika device berada dalam scope validator.',
    'regionMismatch.deviceRegion': 'Region Device',
    'regionMismatch.otherRegion': 'Region lain',
    'regionMismatch.title': 'QR bukan scope validator',
    'regionMismatch.validatorRegion': 'Region Validator',
    'settings.autoSync': 'Auto Sync',
    'settings.autoSyncDescription': 'Sinkronisasi data lapangan',
    'settings.biometrics': 'Akses Biometrik',
    'settings.biometricsDescription': 'FaceID dan fingerprint',
    'settings.checkConnection': 'Cek Koneksi',
    'settings.connectionBackend': 'Koneksi backend Syntrix',
    'settings.connectionOffline': 'Koneksi offline',
    'settings.connectionOnline': 'Koneksi online',
    'settings.connectionStatus': 'Status jaringan: {status} ({type}).',
    'settings.description': 'Atur akses aplikasi dan koneksi backend.',
    'settings.dndBypass': 'Akses Do Not Disturb',
    'settings.dndBypassActive': 'Alert prioritas aktif',
    'settings.dndBypassActiveDescription': 'Syntrix Alerts bisa melewati Do Not Disturb untuk update validasi penting.',
    'settings.dndBypassDescription': 'Izinkan Syntrix-One menjaga notifikasi validasi penting tetap terlihat saat Do Not Disturb aktif.',
    'settings.dndBypassRequired': 'Akses khusus diperlukan',
    'settings.dndBypassRequiredDescription': 'Aktifkan akses Do Not Disturb untuk Syntrix-One, lalu kembali ke Settings.',
    'settings.testNotification': 'Kirim notifikasi uji',
    'settings.testNotificationBody': 'Pipeline notifikasi lokal berfungsi di perangkat ini.',
    'settings.testNotificationDenied': 'Izin notifikasi nonaktif. Aktifkan notifikasi Syntrix-One di Pengaturan sistem, lalu coba lagi.',
    'settings.darkDescription': 'Tampilan gelap',
    'settings.lightDescription': 'Tampilan terang',
    'settings.manualOrSystem': 'Pilih tampilan manual atau biarkan mengikuti pengaturan sistem.',
    'settings.network': 'Konfigurasi Jaringan',
    'settings.notifications': 'Notifikasi',
    'settings.notificationsDescription': 'Update request dan validasi',
    'settings.openDndAccess': 'Buka Akses DND',
    'settings.preferences': 'Preferensi',
    'settings.priorityAlert': 'Alert Prioritas',
    'settings.systemDescription': 'Ikuti tema Android',
    'settings.theme': 'Tema Tampilan',
    'settings.themeMode': 'Mode Aplikasi',
    'settings.title': 'Settings',
    'regional.empty': 'Data progress region belum tersedia.',
    'regional.legend': 'Legend',
    'regional.legendHide': 'Sembunyikan legend',
    'regional.legendShow': 'Tampilkan legend region ({count})',
    'regional.loading': 'Memuat chart progress',
    'regional.monthly': 'Bulanan',
    'regional.subtitle': 'Regional Progress',
    'regional.title': 'Validasi Semua Region',
    'regional.yearly': 'Tahunan',
    'status.critical': 'Kritis',
    'status.optimal': 'Baik',
    'status.warning': 'Perlu Cek',
    'session.expired': 'Sesi sudah berakhir. Silakan login ulang.',
    'session.expiredIdle': 'Sesi otomatis logout karena tidak aktif lebih dari 7 hari.',
    'session.expiredToast': 'Logout otomatis karena idle lebih dari 7 hari.',
    'session.logoutSuccess': 'Logout Berhasil',
    'session.logoutSuccessDescription': 'Sesi validator sudah ditutup.',
    'session.restoreFailed': 'Sesi tidak dapat dipulihkan. Silakan login ulang.',
    'session.roleOnly': 'Aplikasi mobile hanya untuk role validator.',
    'toast.exitApp': 'Keluar Aplikasi',
    'toast.exitAppDescription': 'Tekan sekali lagi untuk keluar.',
    'toast.loginSuccess': 'Login Berhasil',
    'toast.loginSuccessDescription': 'Sinkronisasi data validator dimulai.',
    'validation.attenuationOptional': 'Redaman dBm (opsional)',
    'validation.back': 'Kembali',
    'validation.condition': 'Kondisi',
    'validation.conditionBox': 'Box Perangkat',
    'validation.conditionCable': 'Kerapihan Kabel',
    'validation.conditionChecklist': 'Checklist Kondisi',
    'validation.conditionCleanliness': 'Kebersihan Perangkat',
    'validation.conditionLabel': 'Label Perangkat',
    'validation.conditionNotePlaceholder': 'Catatan teknis jika ada kendala...',
    'validation.conditionPigtail': 'Pigtail dan Adapter',
    'validation.coordinates': 'Koordinat Lapangan',
    'validation.coordinatesDescription': 'Gunakan lokasi GPS saat ini atau isi decimal degree manual.',
    'validation.currentLocation': 'Lokasi Saat Ini',
    'validation.customerRelated': 'Customer terkait',
    'validation.customerAlreadyUsed': 'Customer sudah dipakai',
    'validation.customerAlreadyUsedDescription': 'Customer ini sudah terpasang di port lain pada ODP ini. Lepaskan dulu dari port tersebut.',
    'validation.deviceStatus': 'Status Device',
    'validation.draftRestored': 'Draft lokal dipulihkan. Input teks, pilihan, dan port tersimpan otomatis; foto perlu dipilih ulang jika aplikasi tertutup total.',
    'validation.evidenceFailed': 'Foto evidence gagal',
    'validation.findings': 'Catatan Temuan',
    'validation.findingsPlaceholder': 'Ringkasan hasil validasi lapangan...',
    'validation.formTitle': 'Form Validasi Perangkat',
    'validation.idRequired': 'Perangkat harus dipilih dari scan QR.',
    'validation.identity': 'Identitas',
    'validation.identityTitle': 'Identitas Perangkat',
    'validation.initialInspection': 'Pemeriksaan Awal',
    'validation.initialPhotos': 'Foto Awal',
    'validation.installationRequired': 'Jenis instalasi wajib dipilih.',
    'validation.installationType': 'Jenis Instalasi',
    'validation.issue': 'Issue',
    'validation.issueRemaining': '{count} kendala belum selesai',
    'validation.loading': 'Memuat data validasi',
    'validation.loadingDescription': 'Mengambil master data perangkat, pelanggan, ONT, dan port.',
    'validation.latitudeInvalid': 'Latitude harus desimal derajat antara -90 sampai 90.',
    'validation.locationUnavailable': 'Lokasi saat ini belum tersedia. Pastikan izin lokasi dan GPS aktif, atau isi koordinat manual.',
    'validation.locationUnavailableTitle': 'Lokasi belum tersedia',
    'validation.longitudeInvalid': 'Longitude harus desimal derajat antara -180 sampai 180.',
    'validation.newOdpName': 'Nama Perangkat Baru',
    'validation.newOdpPlaceholder': 'Isi hanya jika nama perangkat berubah',
    'validation.newOdpRequired': 'Nama perangkat baru wajib diisi.',
    'validation.noDevice': 'QR belum terhubung ke data perangkat',
    'validation.notFound': 'Perangkat tidak ditemukan',
    'validation.notFoundDescription': 'Hasil scan QR belum cocok dengan data perangkat terdaftar. Scan ulang QR yang berisi ID, inventory, nama, atau serial perangkat.',
    'validation.noPhoto': 'Belum ada foto',
    'validation.ontRelated': 'ONT terkait',
    'validation.oldOdpName': 'Nama Perangkat Saat Ini',
    'validation.odpTypeRequired': 'Tipe perangkat wajib dipilih.',
    'validation.photoInside': 'Foto bagian dalam perangkat (close-up)',
    'validation.photoOverallFar': 'Foto keseluruhan perangkat (jarak jauh)',
    'validation.photoOverallNear': 'Foto keseluruhan perangkat (jarak dekat)',
    'validation.photoRequired': '{label} wajib dilampirkan.',
    'validation.photoSideViews': 'Foto tampak kanan dan kiri',
    'validation.ports': 'Port',
    'validation.portNotesPlaceholder': 'Catatan port...',
    'validation.portRequired': 'Redaman port {port} wajib diisi.',
    'validation.portReview': 'Port & Redaman',
    'validation.popContext': 'POP',
    'validation.portBrokenNoCustomer': 'Port berstatus rusak. Customer dan ONT tidak dapat diisi.',
    'validation.portUsedRequired': 'Port {port} used wajib punya Customer atau ONT.',
    'validation.preparingPayload': 'Menyiapkan payload validasi...',
    'validation.history': 'Riwayat Validasi',
    'validation.previous': 'Prev',
    'validation.processing': 'Memproses data validasi...',
    'validation.priority': 'Prioritas Validasi',
    'validation.qrOnly': 'Validasi hanya melalui scan QR.',
    'validation.readyApproval': 'Siap dikirim ke approval adminregion',
    'validation.requestSending': 'Mengirim request approval...',
    'validation.recent': 'Terakhir',
    'validation.openMaps': 'Peta',
    'validation.emptyQueue': 'Tidak ada antrean validasi',
    'validation.emptyRecent': 'Belum ada validasi terakhir',
    'validation.searchPlaceholder': 'Cari nama, serial, inventory...',
    'validation.review': 'Review',
    'validation.reviewSubmit': 'Review Submit',
    'validation.selectInstallation': 'Pilih jenis instalasi',
    'validation.selectMaster': 'Pilih Data Master',
    'validation.selectOdpType': 'Pilih tipe perangkat',
    'validation.selectStatus': 'Pilih status',
    'validation.splitterRatio': 'Rasio Splitter',
    'validation.splitterRequired': 'Rasio splitter wajib dipilih.',
    'validation.submit': 'Submit',
    'validation.submitDescription': 'Request approval sudah dibuat. Data lapangan menunggu review admin region.',
    'validation.submitFailed': 'Gagal submit validasi.',
    'validation.submitFailedTitle': 'Submit validasi gagal',
    'validation.submitSuccess': 'Validasi berhasil dikirim',
    'validation.submitSuccessDescription': 'Request approval sudah dibuat. Data lapangan menunggu review admin region.',
    'validation.submitRequest': 'Kirim validasi',
    'validation.submitting': 'Mengirim…',
    'validation.clearDraft': 'Membersihkan draft lokal...',
    'validation.detailOpen': 'Lihat Detail Perangkat',
    'validation.understand': 'Mengerti',
    'validation.next': 'Lanjut',
    'validation.targetOdp': 'Target Perangkat',
    'validation.technicalNoteRequired': 'Catatan {label} wajib diisi jika kondisi bermasalah.',
    'validation.totalPortActual': 'Total Port Aktual',
    'validation.totalPortRequired': 'Kapasitas perangkat wajib diisi.',
    'validation.uploadCondition': 'Mengupload evidence kondisi...',
    'validation.uploadInitial': 'Mengupload foto awal...',
    'validation.validationIncomplete': 'Validasi belum lengkap',
    'validation.valueNumeric': 'Redaman port {port} harus berupa angka.',
  },
};

type LocaleContextValue = {
  locale: AppLocale;
  t: (key: LocaleKey, params?: Record<string, string | number>) => string;
};

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'en',
  t: (key) => dictionary.en[key] || key,
});

export function isAppLocale(value: string | null): value is AppLocale {
  return value === 'en' || value === 'id';
}

export function translate(locale: AppLocale, key: LocaleKey, params?: Record<string, string | number>) {
  let value = dictionary[locale]?.[key] || dictionary.en[key] || key;
  if (!params) return value;
  Object.entries(params).forEach(([paramKey, paramValue]) => {
    value = value.replaceAll(`{${paramKey}}`, String(paramValue));
  });
  return value;
}

export function LocaleProvider({ children, locale }: { children: ReactNode; locale: AppLocale }) {
  return (
    <LocaleContext.Provider value={{ locale, t: (key, params) => translate(locale, key, params) }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
