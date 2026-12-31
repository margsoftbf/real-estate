export class ExceptionConstants {
  public static readonly PropertyErrors = {
    propertyNotFound: {
      code: 50_001,
      message: 'Property not found',
    },
    propertyIsNotYours: {
      code: 50_006,
      message: 'Property is not yours',
    },
    slugAlreadyTaken: {
      code: 50_007,
      message: 'Property with this slug already exists',
    },
    propertyBlocked: {
      code: 50_008,
      message: 'An administrator blocked this listing',
    },
    propertyRented: {
      code: 50_009,
      message: 'This home is taken, end the rental or cancel the sale first',
    },
  };

  public static readonly AuthErrors = {
    userAlreadyExists: {
      code: 60_001,
      message: 'User with this email already exists',
    },
    invalidCredentials: {
      code: 60_002,
      message: 'Invalid email or password',
    },
    invalidResetToken: {
      code: 60_003,
      message: 'This link is no longer valid, request a new one',
    },
    wrongCurrentPassword: {
      code: 60_004,
      message: 'The current password is wrong',
    },
  };

  public static readonly UsersErrors = {
    userNotFound: {
      code: 70_001,
      message: 'User not found',
    },
  };

  public static readonly ApplicationsErrors = {
    applicationNotFound: {
      code: 80_001,
      message: 'Application not found',
    },
    applicationAlreadyExists: {
      code: 80_002,
      message: 'Application already exists',
    },
    applicationPropertyNotFound: {
      code: 80_003,
      message: 'Application property not found',
    },
    propertyAlreadyRented: {
      code: 80_005,
      message: 'Property already has a current renter',
    },
    renterNotAccepted: {
      code: 80_006,
      message: 'Only an accepted applicant can be the current renter',
    },
    ownProperty: {
      code: 80_007,
      message: 'You cannot apply for your own property',
    },
    applicationWithdrawn: {
      code: 80_008,
      message: 'The applicant has withdrawn this application',
    },
    applicationNotPending: {
      code: 80_009,
      message: 'Only a pending application can be withdrawn',
    },
  };

  public static readonly InquiriesErrors = {
    inquiryNotFound: {
      code: 90_001,
      message: 'Inquiry not found',
    },
  };

  public static readonly SavedSearchesErrors = {
    limitReached: {
      code: 91_001,
      message: 'You can save up to 20 searches',
    },
    notFound: {
      code: 91_002,
      message: 'Saved search not found',
    },
  };

  public static readonly PhotosErrors = {
    unsupportedType: {
      code: 92_001,
      message: 'Only JPEG, PNG and WebP photos are allowed',
    },
  };
}
