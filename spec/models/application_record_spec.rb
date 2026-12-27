require "rails_helper"

RSpec.describe ApplicationRecord do
  it "抽象クラスとして設定される" do
    expect(described_class.abstract_class).to eq(true)
  end
end
